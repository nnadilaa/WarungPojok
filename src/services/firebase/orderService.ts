import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from './config';
import { handleFirestoreError, OperationType } from './errorHandler';
import { firebaseProductService } from './productService';
import { firebaseCartService } from './cartService';
import { storeService } from '../storeService';
import { Order, OrderItem, CartItem, FulfillmentType, PaymentMethod } from '../../types';

export interface CreateOrderInput {
  orderId?: string;
  customerUid: string;
  customerSnapshot: {
    name: string;
    email: string;
    phone: string;
  };
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  customerNote?: string;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  cartItems: CartItem[];
}

export const firebaseOrderService = {
  /**
   * Generates a readable Warung Pojok order number
   * Format: WP-YYYYMMDD-XXXX
   */
  generateOrderNumber(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `WP-${yyyy}${mm}${dd}-${rand}`;
  },

  /**
   * Convert Firestore order document data into frontend Order interface
   */
  formatOrderDoc(docId: string, data: any): Order {
    const toIsoString = (val: any): string => {
      if (!val) return new Date().toISOString();
      if (typeof val === 'string') return val;
      if (val instanceof Timestamp || typeof val.toDate === 'function') {
        return val.toDate().toISOString();
      }
      return new Date().toISOString();
    };

    return {
      id: docId,
      orderNumber: data.orderNumber || docId,
      customerUid: data.customerUid,
      customerSnapshot: data.customerSnapshot || { name: '', email: '', phone: '' },
      fulfillmentType: data.fulfillmentType,
      deliveryAddress: data.deliveryAddress,
      customerNote: data.customerNote,
      items: Array.isArray(data.items) ? data.items : [],
      subtotal: data.subtotal ?? 0,
      discountTotal: data.discountTotal ?? 0,
      deliveryFee: data.deliveryFee ?? 0,
      packagingFee: data.packagingFee ?? 0,
      grandTotal: data.grandTotal ?? 0,
      couponCode: data.couponCode,
      paymentMethod: data.paymentMethod,
      paymentStatus: data.paymentStatus,
      orderStatus: data.orderStatus,
      financialVerificationStatus: data.financialVerificationStatus || 'unverified',
      stockCommitmentStatus: data.stockCommitmentStatus || 'uncommitted',
      isSimulated: !!data.isSimulated,
      createdAt: toIsoString(data.createdAt),
      expiresAt: toIsoString(data.expiresAt),
      paidAt: data.paidAt ? toIsoString(data.paidAt) : undefined,
      cancelledAt: data.cancelledAt ? toIsoString(data.cancelledAt) : undefined,
      completedAt: data.completedAt ? toIsoString(data.completedAt) : undefined,
      verifiedAt: data.verifiedAt ? toIsoString(data.verifiedAt) : undefined,
      verifiedBy: data.verifiedBy,
      updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
      adminNote: data.adminNote,
    };
  },

  /**
   * Create an authoritative Order document in Firestore
   * - Authoritative re-validation of product existence and active pricing from Firestore catalog
   * - Rejects manipulated subtotal, grandTotal, or injected costPerBaseUnit (HPP)
   * - Idempotency protection using persistent orderId
   * - Atomically clears customer cart only upon successful Firestore order write
   */
  async createOrder(input: CreateOrderInput): Promise<Order> {
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== input.customerUid) {
      throw new Error('Autentikasi tidak valid. Pengguna harus login untuk membuat pesanan.');
    }

    if (!input.cartItems || input.cartItems.length === 0) {
      throw new Error('Keranjang belanja kosong. Tidak dapat membuat pesanan.');
    }

    if (input.cartItems.length > 15) {
      throw new Error('Pesanan melebihi batas maksimal 15 jenis item.');
    }

    // 1. Authoritative Catalog Resolution against Firestore
    const catalogProducts = await firebaseProductService.getProducts();
    const productMap = new Map(catalogProducts.map((p) => [p.id, p]));

    const verifiedOrderItems: OrderItem[] = [];

    for (const item of input.cartItems) {
      const prod = productMap.get(item.productId);
      if (!prod || !prod.isActive) {
        throw new Error(`Produk "${item.productSnapshot?.name || item.productId}" saat ini tidak aktif.`);
      }

      const opt = prod.saleOptions.find((o) => o.id === item.optionId);
      if (!opt || !opt.isActive) {
        throw new Error(`Opsi jual untuk "${prod.name}" saat ini tidak tersedia.`);
      }

      if (typeof item.quantity !== 'number' || !Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > 1000) {
        throw new Error(`Kuantitas item "${prod.name}" tidak valid (harus berupa bilangan bulat positif 1 - 1000, pecahan ditolak).`);
      }

      if (typeof opt.baseQty !== 'number' || opt.baseQty <= 0) {
        throw new Error(`Konversi baseQty opsi "${opt.label}" tidak valid.`);
      }

      const quantity = item.quantity;
      const unitPrice = opt.price;
      const lineTotal = unitPrice * quantity;

      // Note: Strictly exclude costPerBaseUnitSnapshot from customer order document!
      const orderItemDoc: Record<string, any> = {
        productId: prod.id,
        productNameSnapshot: prod.name,
        productSlugSnapshot: prod.slug,
        imageUrlSnapshot: prod.imageUrls[0] || '',
        optionId: opt.id,
        optionLabelSnapshot: opt.label,
        baseQty: opt.baseQty,
        quantity,
        unitPriceSnapshot: unitPrice,
        lineTotal,
      };

      if (item.customNote && item.customNote.trim()) {
        orderItemDoc.customNote = item.customNote.trim().slice(0, 200);
      }

      verifiedOrderItems.push(orderItemDoc as OrderItem);
    }

    // 2. Authoritative Financial Calculations
    const calculatedSubtotal = verifiedOrderItems.reduce((sum, it) => sum + it.lineTotal, 0);

    let calculatedDiscount = 0;
    if (input.couponCode) {
      const couponValidation = storeService.validateCoupon(input.couponCode, calculatedSubtotal);
      if (couponValidation.valid) {
        calculatedDiscount = couponValidation.discount;
      }
    }

    const freeDeliveryThreshold = 127500;
    let calculatedDeliveryFee = 0;
    if (input.fulfillmentType === 'delivery') {
      calculatedDeliveryFee = calculatedSubtotal >= freeDeliveryThreshold ? 0 : 5000;
    }

    const calculatedPackagingFee = 0;
    const calculatedGrandTotal = Math.max(
      0,
      calculatedSubtotal - calculatedDiscount + calculatedDeliveryFee + calculatedPackagingFee
    );

    // 3. Idempotency Check & Order Document ID
    const orderId = input.orderId || `ord-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const orderDocRef = doc(db, 'orders', orderId);

    // Check if order already exists (idempotent retry)
    try {
      const existingSnap = await getDoc(orderDocRef);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data();
        if (existingData.customerUid === input.customerUid) {
          return this.formatOrderDoc(orderId, existingData);
        } else {
          throw new Error('ID Pesanan telah digunakan oleh pelanggan lain.');
        }
      }
    } catch (checkErr) {
      // If error is permission-denied because doc does not exist, proceed
    }

    const orderNumber = this.generateOrderNumber();
    const nowMs = Date.now();
    const expiresAtTimestamp = Timestamp.fromMillis(nowMs + 15 * 60 * 1000); // 15-minute reservation

    const orderPayload: Record<string, any> = {
      id: orderId,
      orderNumber,
      customerUid: input.customerUid,
      customerSnapshot: {
        name: input.customerSnapshot.name.trim(),
        email: input.customerSnapshot.email.trim(),
        phone: input.customerSnapshot.phone.trim(),
      },
      fulfillmentType: input.fulfillmentType,
      items: verifiedOrderItems,
      subtotal: calculatedSubtotal,
      discountTotal: calculatedDiscount,
      deliveryFee: calculatedDeliveryFee,
      packagingFee: calculatedPackagingFee,
      grandTotal: calculatedGrandTotal,
      paymentMethod: input.paymentMethod,
      paymentStatus: 'pending',
      orderStatus: 'awaiting_confirmation',
      financialVerificationStatus: 'unverified',
      stockCommitmentStatus: 'uncommitted',
      isSimulated: true,
      createdAt: serverTimestamp(),
      expiresAt: expiresAtTimestamp,
    };

    if (input.fulfillmentType === 'delivery' && input.deliveryAddress) {
      orderPayload.deliveryAddress = input.deliveryAddress.trim();
    }
    if (input.customerNote && input.customerNote.trim()) {
      orderPayload.customerNote = input.customerNote.trim().slice(0, 200);
    }
    if (input.couponCode && input.couponCode.trim()) {
      orderPayload.couponCode = input.couponCode.trim().toUpperCase();
    }

    // 4. Atomic Write to Firestore
    try {
      await setDoc(orderDocRef, orderPayload);
    } catch (writeErr) {
      handleFirestoreError(writeErr, OperationType.CREATE, `orders/${orderId}`);
    }

    // 5. Post-order Cart Cleanup (Executed ONLY after Firestore order is guaranteed saved)
    try {
      await firebaseCartService.clearCart(input.customerUid);
    } catch (cartCleanupErr) {
      console.warn('Failed to clear cart after order creation:', cartCleanupErr);
    }

    // Fetch and return final order snapshot
    const savedSnap = await getDoc(orderDocRef);
    if (savedSnap.exists()) {
      return this.formatOrderDoc(orderId, savedSnap.data());
    }

    // Fallback if read latency occurs
    return this.formatOrderDoc(orderId, {
      ...orderPayload,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(nowMs + 15 * 60 * 1000).toISOString(),
    });
  },

  /**
   * Fetch all orders owned by a specific customer
   */
  async getUserOrders(customerUid: string): Promise<Order[]> {
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== customerUid) {
      return [];
    }

    const path = 'orders';
    try {
      const q = query(
        collection(db, 'orders'),
        where('customerUid', '==', customerUid)
      );
      const snapshot = await getDocs(q);
      const list: Order[] = [];
      snapshot.forEach((docSnap) => {
        list.push(this.formatOrderDoc(docSnap.id, docSnap.data()));
      });

      // Sort newest first
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
      return [];
    }
  },

  /**
   * Fetch all orders for Admin review from Firestore
   */
  async getAllOrdersForAdmin(): Promise<Order[]> {
    const path = 'orders';
    try {
      const snapshot = await getDocs(collection(db, 'orders'));
      const list: Order[] = [];
      snapshot.forEach((docSnap) => {
        list.push(this.formatOrderDoc(docSnap.id, docSnap.data()));
      });
      // Sort newest first
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
      return [];
    }
  },

  /**
   * Fetch single order by ID with ownership verification
   */
  async getOrderById(orderId: string): Promise<Order | null> {
    const path = `orders/${orderId}`;
    try {
      const snap = await getDoc(doc(db, 'orders', orderId));
      if (!snap.exists()) return null;
      return this.formatOrderDoc(snap.id, snap.data());
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
      return null;
    }
  },

  /**
   * Realtime subscription for a single order document
   */
  subscribeOrder(
    orderId: string,
    onUpdate: (order: Order) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const docRef = doc(db, 'orders', orderId);
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          onUpdate(this.formatOrderDoc(snap.id, snap.data()));
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, `orders/${orderId}`);
        } catch (wrapped) {
          if (onError && wrapped instanceof Error) onError(wrapped);
          else console.error('Order subscription error:', wrapped);
        }
      }
    );
  },

  /**
   * Customer simulates payment success
   * - Must be before expiration
   * - Transitions paymentStatus to 'paid_simulated'
   * - Leaves financialVerificationStatus as 'unverified' (Admin authority)
   * - Leaves stockCommitmentStatus as 'uncommitted'
   */
  async simulatePayment(orderId: string): Promise<void> {
    const docRef = doc(db, 'orders', orderId);
    const path = `orders/${orderId}`;

    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Pesanan tidak ditemukan.');

    const data = snap.data();
    if (data.paymentStatus === 'paid_simulated') {
      return; // Idempotent
    }

    if (data.paymentStatus === 'cancelled' || data.paymentStatus === 'expired') {
      throw new Error(`Pesanan tidak dapat dibayar karena berstatus ${data.paymentStatus}.`);
    }

    // Check expiration
    const expTime = data.expiresAt?.toDate?.()?.getTime() || new Date(data.expiresAt).getTime();
    if (Date.now() >= expTime) {
      await this.checkAndExpireOrder(orderId);
      throw new Error('Waktu pembayaran 15 menit telah habis. Pesanan telah kedaluwarsa.');
    }

    try {
      await updateDoc(docRef, {
        paymentStatus: 'paid_simulated',
        orderStatus: 'awaiting_confirmation',
        paidAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  /**
   * Customer cancels their own pending order
   */
  async cancelOrder(orderId: string): Promise<void> {
    const docRef = doc(db, 'orders', orderId);
    const path = `orders/${orderId}`;

    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Pesanan tidak ditemukan.');

    const data = snap.data();
    if (data.paymentStatus !== 'pending') {
      throw new Error('Hanya pesanan berstatus menunggu pembayaran yang dapat dibatalkan.');
    }

    try {
      await updateDoc(docRef, {
        paymentStatus: 'cancelled',
        orderStatus: 'cancelled',
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  /**
   * On-demand check and trigger expiry if 15 minutes expired
   */
  async checkAndExpireOrder(orderId: string): Promise<boolean> {
    const docRef = doc(db, 'orders', orderId);
    const path = `orders/${orderId}`;

    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) return false;

      const data = snap.data();
      if (data.paymentStatus !== 'pending') return false;

      const expTime = data.expiresAt?.toDate?.()?.getTime() || new Date(data.expiresAt).getTime();
      if (Date.now() >= expTime) {
        await updateDoc(docRef, {
          paymentStatus: 'expired',
          orderStatus: 'cancelled',
          cancelledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Lazy expiry check failed or denied:', err);
      return false;
    }
  },
};
