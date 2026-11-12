import { 
  Category, 
  Product, 
  Order, 
  OrderItem, 
  StockMovement, 
  Expense, 
  PriceHistory, 
  Promotion, 
  StoreSettings, 
  OrderStatus,
  PaymentStatus 
} from '../types';
import { 
  INITIAL_CATEGORIES, 
  INITIAL_PRODUCTS, 
  INITIAL_PRICE_HISTORIES, 
  INITIAL_EXPENSES, 
  INITIAL_PROMOTIONS, 
  INITIAL_STORE_SETTINGS,
  INITIAL_ORDERS
} from '../data/seedData';
import { generateOrderNumber } from '../utils';

const STORAGE_KEYS = {
  CATEGORIES: 'wp_categories_v2',
  PRODUCTS: 'wp_products_v2',
  ORDERS: 'wp_orders_v2',
  STOCK_MOVEMENTS: 'wp_stock_movements_v2',
  EXPENSES: 'wp_expenses_v2',
  PRICE_HISTORIES: 'wp_price_histories_v2',
  PROMOTIONS: 'wp_promotions_v2',
  SETTINGS: 'wp_store_settings_v2',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return fallback;
    }
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    return JSON.parse(item);
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, data: T): void {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore
  }
}

// Memory cache initialized with local storage
let categories: Category[] = loadFromStorage(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
let products: Product[] = loadFromStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS).map((p) => {
  const seedMatch = INITIAL_PRODUCTS.find((ip) => ip.id === p.id);
  return {
    ...p,
    reorderThreshold: p.reorderThreshold ?? seedMatch?.reorderThreshold ?? 15,
  };
});
let orders: Order[] = loadFromStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
let stockMovements: StockMovement[] = loadFromStorage(STORAGE_KEYS.STOCK_MOVEMENTS, []);
let expenses: Expense[] = loadFromStorage(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);
let priceHistories: PriceHistory[] = loadFromStorage(STORAGE_KEYS.PRICE_HISTORIES, INITIAL_PRICE_HISTORIES);
let promotions: Promotion[] = loadFromStorage(STORAGE_KEYS.PROMOTIONS, INITIAL_PROMOTIONS);
let storeSettings: StoreSettings = loadFromStorage(STORAGE_KEYS.SETTINGS, INITIAL_STORE_SETTINGS);

import { firebaseCategoryService, firebaseProductService } from './firebase';

// Inisialisasi subscription Firestore ke memory cache untuk menjamin single source of truth
try {
  firebaseCategoryService.subscribeCategories(
    (fsCategories) => {
      if (fsCategories.length > 0) {
        categories = fsCategories;
        saveToStorage(STORAGE_KEYS.CATEGORIES, categories);
      }
    },
    (err) => console.warn('[storeService] Category Firestore sync error:', err)
  );

  firebaseProductService.subscribeProducts(
    (fsProducts) => {
      if (fsProducts.length > 0) {
        products = fsProducts.map((fp) => {
          const localMatch = products.find((p) => p.id === fp.id);
          return {
            ...fp,
            costPerBaseUnit: localMatch?.costPerBaseUnit ?? fp.costPerBaseUnit ?? 0,
            reorderThreshold: localMatch?.reorderThreshold ?? fp.reorderThreshold ?? 15,
          };
        });
        saveToStorage(STORAGE_KEYS.PRODUCTS, products);
      }
    },
    (err) => console.warn('[storeService] Product Firestore sync error:', err)
  );
} catch (err) {
  console.warn('[storeService] Failed to initialize Firestore subscriptions:', err);
}

export const storeService = {
  // ================= CATEGORIES =================
  getCategories(): Category[] {
    return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getCategoriesAsync(): Promise<Category[]> {
    try {
      const fsCats = await firebaseCategoryService.getCategories();
      if (fsCats.length > 0) {
        categories = fsCats;
        saveToStorage(STORAGE_KEYS.CATEGORIES, categories);
        return fsCats;
      }
    } catch (err) {
      console.warn('[storeService] getCategoriesAsync fallback to cache:', err);
    }
    return this.getCategories();
  },

  getCategoryBySlug(slug: string): Category | undefined {
    return categories.find((c) => c.slug === slug);
  },

  saveCategory(cat: Omit<Category, 'id'> & { id?: string }): Category {
    const categoryId = cat.id || cat.slug || `cat-${Date.now()}`;
    const newOrUpdated: Category = {
      ...cat,
      id: categoryId,
      productCount: cat.productCount ?? 0,
      isActive: cat.isActive ?? true,
      sortOrder: cat.sortOrder ?? 0,
    };

    if (cat.id) {
      categories = categories.map((c) => (c.id === cat.id ? newOrUpdated : c));
    } else {
      categories.push(newOrUpdated);
    }
    saveToStorage(STORAGE_KEYS.CATEGORIES, categories);

    // Kirim mutasi ke Firestore secara background
    firebaseCategoryService.saveCategory(newOrUpdated).catch((err) => {
      console.error('[storeService] saveCategory Firestore sync error:', err);
    });

    return newOrUpdated;
  },

  async saveCategoryAsync(cat: Omit<Category, 'id'> & { id?: string }): Promise<Category> {
    const saved = await firebaseCategoryService.saveCategory(cat);
    this.saveCategory(saved);
    return saved;
  },

  deleteCategory(id: string): boolean {
    categories = categories.filter((c) => c.id !== id);
    saveToStorage(STORAGE_KEYS.CATEGORIES, categories);

    firebaseCategoryService.deleteCategory(id).catch((err) => {
      console.error('[storeService] deleteCategory Firestore sync error:', err);
    });

    return true;
  },

  async deleteCategoryAsync(id: string): Promise<void> {
    await firebaseCategoryService.deleteCategory(id);
    this.deleteCategory(id);
  },

  // ================= PRODUCTS =================
  getProducts(): Product[] {
    return [...products];
  },

  async getProductsAsync(): Promise<Product[]> {
    try {
      const fsProds = await firebaseProductService.getProducts();
      if (fsProds.length > 0) {
        products = fsProds.map((fp) => {
          const localMatch = products.find((p) => p.id === fp.id);
          return {
            ...fp,
            costPerBaseUnit: localMatch?.costPerBaseUnit ?? fp.costPerBaseUnit ?? 0,
            reorderThreshold: localMatch?.reorderThreshold ?? fp.reorderThreshold ?? 15,
          };
        });
        saveToStorage(STORAGE_KEYS.PRODUCTS, products);
        return [...products];
      }
    } catch (err) {
      console.warn('[storeService] getProductsAsync fallback to cache:', err);
    }
    return this.getProducts();
  },

  getProductById(id: string): Product | undefined {
    return products.find((p) => p.id === id);
  },

  getProductBySlug(slug: string): Product | undefined {
    return products.find((p) => p.slug === slug);
  },

  saveProduct(prodData: Partial<Product> & { name: string; categoryId: string }): Product {
    const now = new Date().toISOString();
    let savedProd: Product;

    if (prodData.id) {
      products = products.map((p) => {
        if (p.id === prodData.id) {
          savedProd = {
            ...p,
            ...prodData,
            updatedAt: now,
          } as Product;
          return savedProd;
        }
        return p;
      });
      savedProd = savedProd! || (prodData as Product);
      saveToStorage(STORAGE_KEYS.PRODUCTS, products);

      // Mutasi Firestore (update)
      firebaseProductService.saveProduct(prodData, true).catch((err) => {
        console.error('[storeService] saveProduct (update) Firestore error:', err);
      });
    } else {
      const newProduct: Product = {
        id: `prod-${Date.now()}`,
        name: prodData.name,
        slug: prodData.slug || prodData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
        categoryId: prodData.categoryId,
        brand: prodData.brand || '',
        shortDescription: prodData.shortDescription || '',
        description: prodData.description || '',
        imageUrls: prodData.imageUrls && prodData.imageUrls.length > 0 
          ? prodData.imageUrls 
          : ['https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&auto=format&fit=crop&q=80'],
        baseUnit: prodData.baseUnit || { code: 'pcs', label: 'Pcs', precision: 1 },
        onHandQtyBase: prodData.onHandQtyBase ?? 10,
        reservedQtyBase: 0,
        costPerBaseUnit: prodData.costPerBaseUnit ?? 5000,
        saleOptions: prodData.saleOptions && prodData.saleOptions.length > 0 
          ? prodData.saleOptions 
          : [{ id: 'opt-single', label: '1 Satuan', baseQty: 1, price: 6000, isActive: true, sortOrder: 1 }],
        isActive: prodData.isActive ?? true,
        isFeatured: prodData.isFeatured ?? false,
        createdAt: now,
        updatedAt: now,
      };
      products.push(newProduct);
      savedProd = newProduct;
      saveToStorage(STORAGE_KEYS.PRODUCTS, products);

      // Mutasi Firestore (create)
      firebaseProductService.saveProduct(newProduct, false).catch((err) => {
        console.error('[storeService] saveProduct (create) Firestore error:', err);
      });
    }

    return savedProd;
  },

  async saveProductAsync(
    prodData: Partial<Product> & { name: string; categoryId: string },
    isEdit: boolean
  ): Promise<Product> {
    const saved = await firebaseProductService.saveProduct(prodData, isEdit);
    this.saveProduct(saved);
    return saved;
  },

  deleteProduct(id: string): boolean {
    products = products.filter((p) => p.id !== id);
    saveToStorage(STORAGE_KEYS.PRODUCTS, products);

    firebaseProductService.deleteProduct(id).catch((err) => {
      console.error('[storeService] deleteProduct Firestore error:', err);
    });

    return true;
  },

  async deleteProductAsync(id: string): Promise<void> {
    await firebaseProductService.deleteProduct(id);
    this.deleteProduct(id);
  },

  /**
   * Migrasi Eksplisit Katalog Seed ke Firestore (Khusus Admin)
   */
  async syncSeedCatalogToFirestore(): Promise<{
    categories: { imported: number; skipped: number };
    products: { imported: number; skipped: number };
  }> {
    const catResult = await firebaseCategoryService.seedCategoriesIfEmpty(INITIAL_CATEGORIES);
    const prodResult = await firebaseProductService.seedProductsIfEmpty(INITIAL_PRODUCTS);
    return {
      categories: catResult,
      products: prodResult,
    };
  },

  // ================= INVENTORY & STOCK MOVEMENTS =================
  getStockMovements(): StockMovement[] {
    return [...stockMovements].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  recordStockMovement(movement: Omit<StockMovement, 'id' | 'createdAt'>): StockMovement {
    const newMovement: StockMovement = {
      ...movement,
      id: `mov-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
    };
    stockMovements.unshift(newMovement);
    saveToStorage(STORAGE_KEYS.STOCK_MOVEMENTS, stockMovements);
    return newMovement;
  },

  receiveStock(productId: string, quantityBase: number, reason: string, actor: string): boolean {
    const prod = products.find((p) => p.id === productId);
    if (!prod || quantityBase <= 0) return false;

    const beforeOnHand = prod.onHandQtyBase;
    const afterOnHand = beforeOnHand + quantityBase;
    prod.onHandQtyBase = afterOnHand;
    prod.updatedAt = new Date().toISOString();

    this.recordStockMovement({
      productId: prod.id,
      productName: prod.name,
      movementType: 'purchase_in',
      quantityBase,
      beforeOnHand,
      afterOnHand,
      beforeReserved: prod.reservedQtyBase,
      afterReserved: prod.reservedQtyBase,
      referenceType: 'manual',
      referenceId: `IN-${Date.now()}`,
      reason: reason || 'Barang masuk supplier/pasar',
      actorName: actor || 'Admin Toko',
    });

    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
    return true;
  },

  manualOutStock(productId: string, quantityBase: number, reason: string, actor: string): { success: boolean; message: string } {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return { success: false, message: 'Produk tidak ditemukan' };
    if (quantityBase <= 0) return { success: false, message: 'Jumlah harus lebih besar dari 0' };

    const available = prod.onHandQtyBase - prod.reservedQtyBase;
    if (quantityBase > available) {
      return { 
        success: false, 
        message: `Stok tidak mencukupi! Stok fisik ${prod.onHandQtyBase}, sedang ditahan pesanan ${prod.reservedQtyBase}. Tersedia hanya ${available}.` 
      };
    }

    const beforeOnHand = prod.onHandQtyBase;
    const afterOnHand = beforeOnHand - quantityBase;
    prod.onHandQtyBase = afterOnHand;
    prod.updatedAt = new Date().toISOString();

    this.recordStockMovement({
      productId: prod.id,
      productName: prod.name,
      movementType: 'manual_out',
      quantityBase: -quantityBase,
      beforeOnHand,
      afterOnHand,
      beforeReserved: prod.reservedQtyBase,
      afterReserved: prod.reservedQtyBase,
      referenceType: 'manual',
      referenceId: `OUT-${Date.now()}`,
      reason: reason || 'Barang keluar manual (rusak/kadaluarsa/konsumsi)',
      actorName: actor || 'Admin Toko',
    });

    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
    return { success: true, message: 'Barang keluar berhasil dicatat' };
  },

  adjustStock(productId: string, newOnHandBase: number, reason: string, actor: string): boolean {
    const prod = products.find((p) => p.id === productId);
    if (!prod || newOnHandBase < prod.reservedQtyBase) return false;

    const beforeOnHand = prod.onHandQtyBase;
    const delta = newOnHandBase - beforeOnHand;
    prod.onHandQtyBase = newOnHandBase;
    prod.updatedAt = new Date().toISOString();

    this.recordStockMovement({
      productId: prod.id,
      productName: prod.name,
      movementType: 'adjustment',
      quantityBase: delta,
      beforeOnHand,
      afterOnHand: newOnHandBase,
      beforeReserved: prod.reservedQtyBase,
      afterReserved: prod.reservedQtyBase,
      referenceType: 'adjustment',
      referenceId: `ADJ-${Date.now()}`,
      reason: reason || 'Penyesuaian stok opname fisik',
      actorName: actor || 'Admin Toko',
    });

    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
    return true;
  },

  // ================= ORDERS & ATOMIC RESERVATIONS =================
  getOrders(): Order[] {
    this.checkAndExpireOrdersOnDemand();
    return [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getOrderById(id: string): Order | undefined {
    this.checkAndExpireOrdersOnDemand();
    return orders.find((o) => o.id === id);
  },

  getUserOrders(customerUid: string): Order[] {
    this.checkAndExpireOrdersOnDemand();
    return orders
      .filter((o) => o.customerUid === customerUid)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  createOrder(orderData: {
    customerUid: string;
    customerSnapshot: { name: string; email: string; phone: string };
    fulfillmentType: 'delivery' | 'pickup';
    deliveryAddress?: string;
    customerNote?: string;
    items: OrderItem[];
    subtotal: number;
    discountTotal: number;
    deliveryFee: number;
    packagingFee: number;
    grandTotal: number;
    couponCode?: string;
    paymentMethod: 'bank_transfer_simulated' | 'qris_simulated' | 'cod_simulated';
  }): { success: boolean; message: string; order?: Order } {
    this.checkAndExpireOrdersOnDemand();

    // 1. Validate real-time stock availability atomically
    for (const item of orderData.items) {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod) {
        return { success: false, message: `Produk ${item.productNameSnapshot} tidak ditemukan.` };
      }
      const neededBaseQty = item.baseQty * item.quantity;
      const available = prod.onHandQtyBase - prod.reservedQtyBase;
      if (neededBaseQty > available) {
        return {
          success: false,
          message: `Stok produk "${prod.name}" tidak mencukupi. Dibutuhkan: ${neededBaseQty} ${prod.baseUnit.label}, tersedia: ${available} ${prod.baseUnit.label}.`,
        };
      }
    }

    // 2. Perform Atomic Reservation
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString(); // 15-minute reservation
    const orderNumber = generateOrderNumber();
    const orderId = `ord-${Date.now()}`;

    for (const item of orderData.items) {
      const prod = products.find((p) => p.id === item.productId)!;
      const neededBaseQty = item.baseQty * item.quantity;
      const beforeReserved = prod.reservedQtyBase;
      prod.reservedQtyBase += neededBaseQty;

      this.recordStockMovement({
        productId: prod.id,
        productName: prod.name,
        movementType: 'reserve',
        quantityBase: neededBaseQty,
        beforeOnHand: prod.onHandQtyBase,
        afterOnHand: prod.onHandQtyBase,
        beforeReserved,
        afterReserved: prod.reservedQtyBase,
        referenceType: 'order',
        referenceId: orderNumber,
        reason: `Reservasi stok checkout 15 menit (Order #${orderNumber})`,
        actorName: orderData.customerSnapshot.name || 'Pelanggan',
      });
    }

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      customerUid: orderData.customerUid,
      customerSnapshot: orderData.customerSnapshot,
      fulfillmentType: orderData.fulfillmentType,
      deliveryAddress: orderData.deliveryAddress,
      customerNote: orderData.customerNote,
      items: orderData.items,
      subtotal: orderData.subtotal,
      discountTotal: orderData.discountTotal,
      deliveryFee: orderData.deliveryFee,
      packagingFee: orderData.packagingFee,
      grandTotal: orderData.grandTotal,
      couponCode: orderData.couponCode,
      paymentMethod: orderData.paymentMethod,
      paymentStatus: 'pending',
      orderStatus: 'awaiting_confirmation',
      createdAt: now.toISOString(),
      expiresAt,
    };

    orders.unshift(newOrder);
    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
    saveToStorage(STORAGE_KEYS.ORDERS, orders);

    return { success: true, message: 'Pesanan berhasil dibuat', order: newOrder };
  },

  simulatePaymentSuccess(orderId: string, actor: string = 'Pembeli'): { success: boolean; message: string; order?: Order } {
    this.checkAndExpireOrdersOnDemand();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, message: 'Pesanan tidak ditemukan' };

    if (order.paymentStatus === 'paid_simulated') {
      return { success: false, message: 'Pesanan ini sudah berstatus lunas sebelumnya.' };
    }

    if (order.paymentStatus === 'cancelled' || order.paymentStatus === 'expired') {
      return { success: false, message: `Pesanan tidak dapat dibayar karena sudah berstatus ${order.paymentStatus}.` };
    }

    // Verify expiration using current server/browser timestamp
    if (new Date().getTime() > new Date(order.expiresAt).getTime()) {
      this.cancelOrExpireSingleOrder(order, 'expired', 'Waktu reservasi 15 menit berakhir');
      return { success: false, message: 'Waktu pembayaran 15 menit telah habis. Pesanan telah kedaluwarsa.' };
    }

    // Commit stock: decrement onHand and decrement reserved by the same amount
    for (const item of order.items) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        const itemQtyBase = item.baseQty * item.quantity;
        const beforeOnHand = prod.onHandQtyBase;
        const afterOnHand = Math.max(0, beforeOnHand - itemQtyBase);
        const beforeReserved = prod.reservedQtyBase;
        const afterReserved = Math.max(0, beforeReserved - itemQtyBase);

        prod.onHandQtyBase = afterOnHand;
        prod.reservedQtyBase = afterReserved;
        prod.soldCount = (prod.soldCount || 0) + item.quantity;
        prod.updatedAt = new Date().toISOString();

        this.recordStockMovement({
          productId: prod.id,
          productName: prod.name,
          movementType: 'sale_commit',
          quantityBase: -itemQtyBase,
          beforeOnHand,
          afterOnHand,
          beforeReserved,
          afterReserved,
          referenceType: 'order',
          referenceId: order.orderNumber,
          reason: `Pengurangan stok fisik pesanan lunas simulasi (Order #${order.orderNumber})`,
          actorName: actor,
        });
      }
    }

    order.paymentStatus = 'paid_simulated';
    order.orderStatus = 'awaiting_confirmation';
    order.paidAt = new Date().toISOString();

    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
    saveToStorage(STORAGE_KEYS.ORDERS, orders);

    return { success: true, message: 'Simulasi pembayaran berhasil! Pesanan diteruskan ke admin.', order };
  },

  cancelOrder(orderId: string, reason: string = 'Dibatalkan oleh pengguna', actor: string = 'Pembeli'): { success: boolean; message: string; order?: Order } {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { success: false, message: 'Pesanan tidak ditemukan' };

    if (order.paymentStatus === 'paid_simulated') {
      return { success: false, message: 'Pesanan yang sudah lunas tidak dapat dibatalkan secara langsung.' };
    }

    if (order.paymentStatus === 'cancelled' || order.paymentStatus === 'expired') {
      return { success: false, message: 'Pesanan ini sudah dibatalkan sebelumnya.' };
    }

    this.cancelOrExpireSingleOrder(order, 'cancelled', reason, actor);
    return { success: true, message: 'Pesanan berhasil dibatalkan dan reservasi stok telah dilepas.', order };
  },

  cancelOrExpireSingleOrder(order: Order, status: 'cancelled' | 'expired', reason: string, actor: string = 'Sistem'): void {
    // Release reserved stock safely (idempotent)
    for (const item of order.items) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        const itemQtyBase = item.baseQty * item.quantity;
        const beforeReserved = prod.reservedQtyBase;
        const afterReserved = Math.max(0, beforeReserved - itemQtyBase);
        prod.reservedQtyBase = afterReserved;
        prod.updatedAt = new Date().toISOString();

        this.recordStockMovement({
          productId: prod.id,
          productName: prod.name,
          movementType: 'release',
          quantityBase: -itemQtyBase,
          beforeOnHand: prod.onHandQtyBase,
          afterOnHand: prod.onHandQtyBase,
          beforeReserved,
          afterReserved,
          referenceType: 'order',
          referenceId: order.orderNumber,
          reason: `Pelepasan stok ditahan (${status === 'expired' ? 'Kedaluwarsa 15 Menit' : reason})`,
          actorName: actor,
        });
      }
    }

    order.paymentStatus = status;
    order.orderStatus = 'cancelled';
    order.cancelledAt = new Date().toISOString();

    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
    saveToStorage(STORAGE_KEYS.ORDERS, orders);
  },

  checkAndExpireOrdersOnDemand(): void {
    const nowTime = new Date().getTime();
    let hasChanges = false;

    for (const order of orders) {
      if (order.paymentStatus === 'pending') {
        const expTime = new Date(order.expiresAt).getTime();
        if (nowTime > expTime) {
          this.cancelOrExpireSingleOrder(order, 'expired', 'Batas waktu pembayaran 15 menit habis', 'Sistem (On-demand)');
          hasChanges = true;
        }
      }
    }

    if (hasChanges) {
      saveToStorage(STORAGE_KEYS.PRODUCTS, products);
      saveToStorage(STORAGE_KEYS.ORDERS, orders);
    }
  },

  updateOrderStatus(orderId: string, newStatus: OrderStatus): boolean {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return false;

    order.orderStatus = newStatus;
    if (newStatus === 'completed') {
      order.completedAt = new Date().toISOString();
    }
    saveToStorage(STORAGE_KEYS.ORDERS, orders);
    return true;
  },

  // ================= PRICE HISTORY =================
  getPriceHistories(): PriceHistory[] {
    return [...priceHistories].sort((a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime());
  },

  addPriceHistory(data: {
    productId: string;
    productName: string;
    unitLabel: string;
    oldPrice: number;
    newPrice: number;
    note?: string;
  }): PriceHistory {
    const changeAmount = Math.abs(data.newPrice - data.oldPrice);
    const changeDirection = data.newPrice >= data.oldPrice ? 'up' : 'down';
    const now = new Date().toISOString();

    const newHistory: PriceHistory = {
      id: `ph-${Date.now()}`,
      productId: data.productId,
      productName: data.productName,
      unitLabel: data.unitLabel,
      oldPrice: data.oldPrice,
      newPrice: data.newPrice,
      changeAmount,
      changeDirection,
      effectiveDate: now,
      note: data.note || 'Penyesuaian harga pasar',
      createdAt: now,
    };

    priceHistories.unshift(newHistory);
    saveToStorage(STORAGE_KEYS.PRICE_HISTORIES, priceHistories);
    return newHistory;
  },

  // ================= EXPENSES =================
  getExpenses(): Expense[] {
    return [...expenses].sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime());
  },

  addExpense(data: Omit<Expense, 'id' | 'createdAt'>): Expense {
    const newExpense: Expense = {
      ...data,
      id: `exp-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    expenses.unshift(newExpense);
    saveToStorage(STORAGE_KEYS.EXPENSES, expenses);
    return newExpense;
  },

  deleteExpense(id: string): boolean {
    expenses = expenses.filter((e) => e.id !== id);
    saveToStorage(STORAGE_KEYS.EXPENSES, expenses);
    return true;
  },

  // ================= PROMOTIONS & COUPONS =================
  getPromotions(): Promotion[] {
    return [...promotions];
  },

  validateCoupon(code: string, subtotal: number): { valid: boolean; discount: number; message: string } {
    const promo = promotions.find((p) => p.code.toUpperCase() === code.trim().toUpperCase() && p.isActive);
    if (!promo) {
      return { valid: false, discount: 0, message: 'Kode kupon tidak valid atau sudah tidak berlaku.' };
    }
    if (subtotal < promo.minPurchase) {
      return {
        valid: false,
        discount: 0,
        message: `Minimal belanja untuk kupon ini adalah Rp${promo.minPurchase.toLocaleString('id-ID')}.`,
      };
    }
    let discount = 0;
    if (promo.discountType === 'fixed') {
      discount = promo.discountValue;
    } else {
      discount = (subtotal * promo.discountValue) / 100;
      if (promo.maxDiscount) {
        discount = Math.min(discount, promo.maxDiscount);
      }
    }
    return {
      valid: true,
      discount,
      message: `Kupon "${promo.name}" berhasil diterapkan (-Rp${discount.toLocaleString('id-ID')})`,
    };
  },

  // ================= STORE SETTINGS =================
  getSettings(): StoreSettings {
    return { ...storeSettings };
  },

  updateSettings(newSettings: Partial<StoreSettings>): StoreSettings {
    storeSettings = {
      ...storeSettings,
      ...newSettings,
      updatedAt: new Date().toISOString(),
    };
    saveToStorage(STORAGE_KEYS.SETTINGS, storeSettings);
    return storeSettings;
  },

  // ================= FINANCIAL & INVENTORY REPORTS =================
  getFinancialReport(startDate?: string, endDate?: string) {
    this.checkAndExpireOrdersOnDemand();

    // Only count orders that have been paid (simulated)
    let filteredOrders = orders.filter((o) => o.paymentStatus === 'paid_simulated');
    let filteredExpenses = [...expenses];

    if (startDate) {
      const startMs = new Date(startDate).getTime();
      filteredOrders = filteredOrders.filter((o) => new Date(o.createdAt).getTime() >= startMs);
      filteredExpenses = filteredExpenses.filter((e) => new Date(e.expenseDate).getTime() >= startMs);
    }

    if (endDate) {
      const endMs = new Date(endDate).getTime() + 86400000; // End of the day
      filteredOrders = filteredOrders.filter((o) => new Date(o.createdAt).getTime() <= endMs);
      filteredExpenses = filteredExpenses.filter((e) => new Date(e.expenseDate).getTime() <= endMs);
    }

    // 1. Total Omzet / Penjualan Bersih
    const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.subtotal - o.discountTotal), 0);

    // 2. Total HPP (Cost of Goods Sold) based on modal snapshot at time of order
    let totalHPP = 0;
    for (const order of filteredOrders) {
      for (const item of order.items) {
        const itemHPP = (item.costPerBaseUnitSnapshot ?? 0) * item.baseQty * item.quantity;
        totalHPP += itemHPP;
      }
    }

    // 3. Gross Profit (Laba Kotor)
    const grossProfit = totalRevenue - totalHPP;

    // 4. Total Expenses (Pengeluaran Operasional)
    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

    // 5. Net Estimated Profit (Estimasi Laba Bersih)
    const netEstimatedProfit = grossProfit - totalExpenses;

    return {
      orderCount: filteredOrders.length,
      totalRevenue,
      totalHPP,
      grossProfit,
      totalExpenses,
      netEstimatedProfit,
      orders: filteredOrders,
      expenses: filteredExpenses,
    };
  },

  // ================= CUSTOMERS =================
  getCustomers() {
    let usersList: any[] = [];
    try {
      const savedUsers = localStorage.getItem('wp_all_users_v1');
      if (savedUsers) {
        usersList = JSON.parse(savedUsers);
      }
    } catch {
      usersList = [];
    }

    const customersMap = new Map<string, {
      uid: string;
      name: string;
      email: string;
      phone: string;
      joinedDate: string;
      totalOrders: number;
      totalSpent: number;
      lastOrderDate?: string;
    }>();

    // From user accounts (excluding admin)
    usersList
      .filter((u: any) => u.role === 'customer')
      .forEach((u: any) => {
        customersMap.set(u.uid, {
          uid: u.uid,
          name: u.name,
          email: u.email,
          phone: u.phone || '-',
          joinedDate: u.createdAt || '2026-10-01T08:00:00Z',
          totalOrders: 0,
          totalSpent: 0,
        });
      });

    // Aggregate from orders
    for (const order of orders) {
      const uid = order.customerUid || `guest-${order.customerSnapshot.email}`;
      let entry = customersMap.get(uid);
      if (!entry) {
        entry = {
          uid,
          name: order.customerSnapshot.name || 'Pelanggan Toko',
          email: order.customerSnapshot.email || '-',
          phone: order.customerSnapshot.phone || '-',
          joinedDate: order.createdAt,
          totalOrders: 0,
          totalSpent: 0,
        };
        customersMap.set(uid, entry);
      }

      entry.totalOrders += 1;
      if (order.paymentStatus === 'paid_simulated') {
        entry.totalSpent += (order.subtotal - order.discountTotal);
      }
      if (!entry.lastOrderDate || new Date(order.createdAt).getTime() > new Date(entry.lastOrderDate).getTime()) {
        entry.lastOrderDate = order.createdAt;
      }
    }

    return Array.from(customersMap.values());
  },

  // ================= DASHBOARD ANALYTICS =================
  getDashboardAnalytics(period: 'today' | '7d' | '30d' | 'month' | 'all' = '7d') {
    this.checkAndExpireOrdersOnDemand();

    const now = new Date();
    let currentStartMs = 0;
    let prevStartMs = 0;
    let prevEndMs = 0;
    const currentEndMs = now.getTime();

    if (period === 'today') {
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      currentStartMs = today.getTime();
      prevStartMs = currentStartMs - 86400000;
      prevEndMs = currentStartMs;
    } else if (period === '7d') {
      currentStartMs = currentEndMs - 7 * 86400000;
      prevStartMs = currentStartMs - 7 * 86400000;
      prevEndMs = currentStartMs;
    } else if (period === '30d') {
      currentStartMs = currentEndMs - 30 * 86400000;
      prevStartMs = currentStartMs - 30 * 86400000;
      prevEndMs = currentStartMs;
    } else if (period === 'month') {
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      currentStartMs = firstOfMonth.getTime();
      const firstOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      prevStartMs = firstOfPrevMonth.getTime();
      prevEndMs = currentStartMs;
    } else {
      // 'all'
      currentStartMs = 0;
    }

    // Filter paid simulated orders for current and previous period
    const allPaidOrders = orders.filter((o) => o.paymentStatus === 'paid_simulated');
    const currentPaidOrders = currentStartMs === 0 
      ? allPaidOrders 
      : allPaidOrders.filter((o) => {
          const t = new Date(o.paidAt || o.createdAt).getTime();
          return t >= currentStartMs && t <= currentEndMs;
        });

    const prevPaidOrders = (currentStartMs === 0 || prevStartMs === 0) 
      ? [] 
      : allPaidOrders.filter((o) => {
          const t = new Date(o.paidAt || o.createdAt).getTime();
          return t >= prevStartMs && t < prevEndMs;
        });

    // 1. Total Revenue (Omzet)
    const currentRevenue = currentPaidOrders.reduce((sum, o) => sum + (o.subtotal - o.discountTotal), 0);
    const prevRevenue = prevPaidOrders.reduce((sum, o) => sum + (o.subtotal - o.discountTotal), 0);
    const revenueGrowth = prevRevenue > 0 ? ((currentRevenue - prevRevenue) / prevRevenue) * 100 : 0;

    // 2. Total Orders
    const currentOrderCount = currentPaidOrders.length;
    const prevOrderCount = prevPaidOrders.length;
    const orderGrowth = prevOrderCount > 0 ? ((currentOrderCount - prevOrderCount) / prevOrderCount) * 100 : 0;

    // 3. Products
    const activeProducts = products.filter((p) => p.isActive);
    const totalProducts = activeProducts.length;

    // 4. Customers
    const customers = this.getCustomers();
    const totalCustomers = customers.length;

    // 5. Expenses
    const currentExpenses = currentStartMs === 0 
      ? expenses 
      : expenses.filter((e) => {
          const t = new Date(e.expenseDate).getTime();
          return t >= currentStartMs && t <= currentEndMs;
        });
    const totalExpenses = currentExpenses.reduce((sum, e) => sum + e.amount, 0);

    // 6. Net Profit
    let totalHPP = 0;
    for (const order of currentPaidOrders) {
      for (const item of order.items) {
        totalHPP += (item.costPerBaseUnitSnapshot || 0) * (item.baseQty || 1) * item.quantity;
      }
    }
    const grossProfit = currentRevenue - totalHPP;
    const netProfit = grossProfit - totalExpenses;

    // 7. Sales Over Time (Chart Data)
    // Generate daily buckets
    const daysCount = period === 'today' ? 1 : period === '7d' ? 7 : period === '30d' ? 30 : 14;
    const chartMap = new Map<string, { label: string; revenue: number; orderCount: number }>();

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const label = daysCount <= 7 
        ? `${dayNames[d.getDay()]} (${dd}/${mm})` 
        : `${dd} ${monthNames[d.getMonth()]}`;

      chartMap.set(key, { label, revenue: 0, orderCount: 0 });
    }

    for (const order of currentPaidOrders) {
      const orderDate = new Date(order.paidAt || order.createdAt);
      const yyyy = orderDate.getFullYear();
      const mm = String(orderDate.getMonth() + 1).padStart(2, '0');
      const dd = String(orderDate.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const bucket = chartMap.get(key);
      if (bucket) {
        bucket.revenue += (order.subtotal - order.discountTotal);
        bucket.orderCount += 1;
      }
    }

    const chartData = Array.from(chartMap.entries()).map(([dateKey, val]) => ({
      date: dateKey,
      label: val.label,
      revenue: val.revenue,
      orderCount: val.orderCount,
    }));

    // 8. Sales By Category (Donut Chart)
    const categoryMap = new Map<string, number>();
    for (const cat of categories) {
      categoryMap.set(cat.id, 0);
    }

    for (const order of currentPaidOrders) {
      for (const item of order.items) {
        const prod = products.find((p) => p.id === item.productId);
        const catId = prod?.categoryId || 'sembako';
        categoryMap.set(catId, (categoryMap.get(catId) || 0) + item.lineTotal);
      }
    }

    const totalCategorySales = Array.from(categoryMap.values()).reduce((a, b) => a + b, 0);
    const categoryPalette = [
      '#059669', // Emerald
      '#0284c7', // Sky
      '#8b5cf6', // Violet
      '#f59e0b', // Amber
      '#ec4899', // Pink
      '#14b8a6', // Teal
      '#6366f1', // Indigo
      '#64748b', // Slate
    ];

    const categorySales = categories
      .map((cat, idx) => {
        const sales = categoryMap.get(cat.id) || 0;
        const percentage = totalCategorySales > 0 ? (sales / totalCategorySales) * 100 : 0;
        return {
          id: cat.id,
          name: cat.name,
          sales,
          percentage: Number(percentage.toFixed(1)),
          color: categoryPalette[idx % categoryPalette.length],
        };
      })
      .filter((c) => c.sales > 0 || totalCategorySales === 0)
      .sort((a, b) => b.sales - a.sales);

    // 9. Top Products
    // Rank by soldCount or revenue from order items
    const topProducts = [...products]
      .filter((p) => p.isActive)
      .sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
      .slice(0, 5)
      .map((p) => {
        const cat = categories.find((c) => c.id === p.categoryId);
        const defaultOpt = p.saleOptions.find((o) => o.isActive) || p.saleOptions[0];
        const estimatedRevenue = (p.soldCount || 0) * (defaultOpt?.price || 10000);
        return {
          id: p.id,
          name: p.name,
          categoryName: cat?.name || 'Sembako',
          imageUrl: p.imageUrls[0],
          soldCount: p.soldCount || 0,
          unitLabel: p.baseUnit.label,
          estimatedRevenue,
        };
      });

    // 10. Recent Orders (5 to 10)
    const recentOrders = orders.slice(0, 8);

    // 11. Inventory Status based on defined reorder threshold
    const outOfStock = products.filter((p) => (p.onHandQtyBase - p.reservedQtyBase) <= 0);
    const lowStock = products.filter((p) => {
      const avail = p.onHandQtyBase - p.reservedQtyBase;
      const threshold = p.reorderThreshold ?? 15;
      return avail > 0 && avail <= threshold;
    });
    const safeStock = products.filter((p) => {
      const avail = p.onHandQtyBase - p.reservedQtyBase;
      const threshold = p.reorderThreshold ?? 15;
      return avail > threshold;
    });

    return {
      period,
      revenue: currentRevenue,
      prevRevenue,
      revenueGrowth,
      orders: currentOrderCount,
      prevOrders: prevOrderCount,
      orderGrowth,
      totalProducts,
      totalCustomers,
      totalExpenses,
      grossProfit,
      totalHPP,
      netProfit,
      chartData,
      categorySales,
      totalCategorySales,
      topProducts,
      recentOrders,
      inventory: {
        outOfStock,
        lowStock,
        safeStock,
      },
    };
  },

  getLowStockSummary(defaultThreshold: number = 15) {
    const all = this.getProducts().filter((p) => p.isActive);
    const belowThreshold = all.map((p) => {
      const availableQty = p.onHandQtyBase - p.reservedQtyBase;
      const threshold = p.reorderThreshold ?? defaultThreshold;
      const isOut = availableQty <= 0;
      const isLow = availableQty > 0 && availableQty <= threshold;
      const deficit = Math.max(0, threshold - Math.max(0, availableQty));
      const estimatedRestockCost = deficit * p.costPerBaseUnit;

      return {
        product: p,
        availableQty,
        onHandQty: p.onHandQtyBase,
        reservedQty: p.reservedQtyBase,
        threshold,
        deficit,
        isOut,
        isLow,
        isBelowThreshold: isOut || isLow,
        percentOfThreshold: Math.min(100, Math.round((Math.max(0, availableQty) / threshold) * 100)),
        estimatedRestockCost,
      };
    })
    .filter((item) => item.isBelowThreshold)
    .sort((a, b) => a.availableQty - b.availableQty);

    const outOfStockCount = belowThreshold.filter((i) => i.isOut).length;
    const lowStockCount = belowThreshold.filter((i) => i.isLow).length;
    const totalRestockCost = belowThreshold.reduce((sum, i) => sum + i.estimatedRestockCost, 0);

    return {
      items: belowThreshold,
      totalBelowThreshold: belowThreshold.length,
      outOfStockCount,
      lowStockCount,
      totalRestockCost,
    };
  },
};

