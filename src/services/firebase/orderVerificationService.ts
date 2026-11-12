import {
  doc,
  getDoc,
  updateDoc,
  serverTimestamp,
  runTransaction,
} from 'firebase/firestore';
import { auth, db } from './config';
import { handleFirestoreError, OperationType } from './errorHandler';
import { firebaseProductService } from './productService';
import { storeService } from '../storeService';
import { Order, Product } from '../../types';

export type ItemVerificationStatus =
  | 'MATCH'
  | 'PRICE_MISMATCH'
  | 'OPTION_NOT_FOUND'
  | 'PRODUCT_NOT_FOUND'
  | 'PRODUCT_INACTIVE'
  | 'OPTION_INACTIVE'
  | 'INVALID_QUANTITY'
  | 'BASE_QTY_MISMATCH'
  | 'NAME_MISMATCH'
  | 'UNVERIFIABLE';

export interface ItemVerificationDetail {
  productId: string;
  optionId: string;
  status: ItemVerificationStatus;
  message: string;
  snapshotName: string;
  catalogName?: string;
  snapshotOptionLabel: string;
  catalogOptionLabel?: string;
  quantity: number;
  snapshotBaseQty: number;
  expectedBaseQty?: number;
  snapshotUnitPrice: number;
  catalogUnitPrice?: number;
  snapshotLineTotal: number;
  expectedLineTotal?: number;
}

export interface FinancialVerificationSummary {
  snapshotSubtotal: number;
  expectedSubtotal: number;
  subtotalMatch: boolean;
  snapshotDiscount: number;
  expectedDiscount: number;
  discountMatch: boolean;
  discountVerifiable: boolean;
  snapshotDeliveryFee: number;
  expectedDeliveryFee: number;
  deliveryFeeMatch: boolean;
  snapshotPackagingFee: number;
  expectedPackagingFee: number;
  packagingFeeMatch: boolean;
  snapshotGrandTotal: number;
  expectedGrandTotal: number;
  grandTotalMatch: boolean;
}

export interface RevalidateOrderOptions {
  injectedCatalogProducts?: Product[];
  officialPackagingFee?: number;
  packagingFeeVerifiable?: boolean;
  deliveryFeeVerifiable?: boolean;
  officialDeliveryFee?: number;
  officialFreeDeliveryThreshold?: number;
}

export interface OrderVerificationResult {
  orderId: string;
  overallStatus: 'VALID' | 'INVALID' | 'UNVERIFIABLE';
  canApprove: boolean;
  reasons: string[];
  itemsAnalysis: ItemVerificationDetail[];
  financialSummary: FinancialVerificationSummary;
  auditTimestamp: string;
}

export const firebaseOrderVerificationService = {
  /**
   * Melakukan audit & verifikasi independen terhadap dokumen pesanan
   * Membaca ulang setiap item terhadap katalog Firestore terkini secara mendalam.
   */
  async revalidateOrder(
    order: Order,
    optionsOrInjectedProducts?: RevalidateOrderOptions | Product[]
  ): Promise<OrderVerificationResult> {
    const reasons: string[] = [];
    const itemsAnalysis: ItemVerificationDetail[] = [];

    // Parse options
    let options: RevalidateOrderOptions = {};
    if (Array.isArray(optionsOrInjectedProducts)) {
      options = { injectedCatalogProducts: optionsOrInjectedProducts };
    } else if (optionsOrInjectedProducts) {
      options = optionsOrInjectedProducts;
    }

    // 1. Fetch live product catalog directly from Firestore
    let catalogProducts: Product[] = [];
    if (options.injectedCatalogProducts && options.injectedCatalogProducts.length > 0) {
      catalogProducts = options.injectedCatalogProducts;
    } else {
      try {
        catalogProducts = await firebaseProductService.getProducts();
      } catch (err) {
        return {
          orderId: order.id,
          overallStatus: 'UNVERIFIABLE',
          canApprove: false,
          reasons: ['Gagal mengambil katalog produk Firestore untuk verifikasi independen.'],
          itemsAnalysis: [],
          financialSummary: {
            snapshotSubtotal: order.subtotal,
            expectedSubtotal: 0,
            subtotalMatch: false,
            snapshotDiscount: order.discountTotal,
            expectedDiscount: 0,
            discountMatch: false,
            discountVerifiable: false,
            snapshotDeliveryFee: order.deliveryFee,
            expectedDeliveryFee: 0,
            deliveryFeeMatch: false,
            snapshotPackagingFee: order.packagingFee,
            expectedPackagingFee: 0,
            packagingFeeMatch: false,
            snapshotGrandTotal: order.grandTotal,
            expectedGrandTotal: 0,
            grandTotalMatch: false,
          },
          auditTimestamp: new Date().toISOString(),
        };
      }
    }

    const productMap = new Map<string, Product>(catalogProducts.map((p) => [p.id, p]));

    // 2. Pre-condition Checks (Order status & simulation constraints)
    if (order.financialVerificationStatus === 'verified_by_admin') {
      reasons.push('Pesanan sudah pernah diverifikasi sebelumnya.');
    }
    if (order.financialVerificationStatus === 'rejected') {
      reasons.push('Pesanan telah berstatus ditolak.');
    }
    if (order.paymentStatus !== 'paid_simulated') {
      reasons.push(`Status pembayaran adalah "${order.paymentStatus}" (Hanya pesanan "paid_simulated" yang dapat diverifikasi).`);
    }
    if (order.orderStatus === 'cancelled') {
      reasons.push('Pesanan telah dibatalkan.');
    }

    // Check expiration
    const expTime = new Date(order.expiresAt).getTime();
    if (Date.now() >= expTime && order.paymentStatus === 'pending') {
      reasons.push('Pesanan telah melewati batas waktu kedaluwarsa 15 menit.');
    }

    // Check items existence
    if (!order.items || order.items.length === 0) {
      reasons.push('Pesanan tidak memiliki item belanja.');
    }
    if (order.items && order.items.length > 15) {
      reasons.push('Jumlah jenis item melebihi batas maksimal sistem (15 item).');
    }

    // 3. Deep item-by-item verification (Every single item, not just items[0])
    let calculatedExpectedSubtotal = 0;
    let hasInvalidItem = false;
    let hasUnverifiableItem = false;

    const seenOptionKeys = new Set<string>();

    for (let i = 0; i < (order.items || []).length; i++) {
      const item = order.items[i];
      const itemKey = `${item.productId}_${item.optionId}`;

      // Check duplicate items
      if (seenOptionKeys.has(itemKey)) {
        reasons.push(`Item pada baris ${i + 1} duplikat dengan item sebelumnya (${item.productNameSnapshot}).`);
        hasInvalidItem = true;
      }
      seenOptionKeys.add(itemKey);

      // A. Check Product Existence
      const catalogProd = productMap.get(item.productId);
      if (!catalogProd) {
        itemsAnalysis.push({
          productId: item.productId,
          optionId: item.optionId,
          status: 'PRODUCT_NOT_FOUND',
          message: `Produk ID "${item.productId}" tidak ditemukan pada katalog Firestore.`,
          snapshotName: item.productNameSnapshot,
          snapshotOptionLabel: item.optionLabelSnapshot,
          quantity: item.quantity,
          snapshotBaseQty: item.baseQty,
          snapshotUnitPrice: item.unitPriceSnapshot,
          snapshotLineTotal: item.lineTotal,
        });
        reasons.push(`Baris ${i + 1}: Produk "${item.productNameSnapshot}" tidak terdaftar di katalog Firestore.`);
        hasInvalidItem = true;
        continue;
      }

      // B. Check Product Active Status
      if (!catalogProd.isActive) {
        itemsAnalysis.push({
          productId: item.productId,
          optionId: item.optionId,
          status: 'PRODUCT_INACTIVE',
          message: `Produk "${catalogProd.name}" saat ini nonaktif di toko.`,
          snapshotName: item.productNameSnapshot,
          catalogName: catalogProd.name,
          snapshotOptionLabel: item.optionLabelSnapshot,
          quantity: item.quantity,
          snapshotBaseQty: item.baseQty,
          snapshotUnitPrice: item.unitPriceSnapshot,
          snapshotLineTotal: item.lineTotal,
        });
        reasons.push(`Baris ${i + 1}: Produk "${catalogProd.name}" berstatus nonaktif di katalog.`);
        hasInvalidItem = true;
        continue;
      }

      // C. Check Sale Option Existence
      const catalogOption = catalogProd.saleOptions.find((o) => o.id === item.optionId);
      if (!catalogOption) {
        itemsAnalysis.push({
          productId: item.productId,
          optionId: item.optionId,
          status: 'OPTION_NOT_FOUND',
          message: `Opsi jual ID "${item.optionId}" tidak ditemukan pada produk "${catalogProd.name}".`,
          snapshotName: item.productNameSnapshot,
          catalogName: catalogProd.name,
          snapshotOptionLabel: item.optionLabelSnapshot,
          quantity: item.quantity,
          snapshotBaseQty: item.baseQty,
          snapshotUnitPrice: item.unitPriceSnapshot,
          snapshotLineTotal: item.lineTotal,
        });
        reasons.push(`Baris ${i + 1}: Opsi jual "${item.optionLabelSnapshot}" tidak ditemukan di produk.`);
        hasInvalidItem = true;
        continue;
      }

      // D. Check Sale Option Active Status
      if (!catalogOption.isActive) {
        itemsAnalysis.push({
          productId: item.productId,
          optionId: item.optionId,
          status: 'OPTION_INACTIVE',
          message: `Opsi jual "${catalogOption.label}" saat ini tidak aktif.`,
          snapshotName: item.productNameSnapshot,
          catalogName: catalogProd.name,
          snapshotOptionLabel: item.optionLabelSnapshot,
          catalogOptionLabel: catalogOption.label,
          quantity: item.quantity,
          snapshotBaseQty: item.baseQty,
          snapshotUnitPrice: item.unitPriceSnapshot,
          snapshotLineTotal: item.lineTotal,
        });
        reasons.push(`Baris ${i + 1}: Opsi jual "${catalogOption.label}" berstatus tidak aktif.`);
        hasInvalidItem = true;
        continue;
      }

      // E. Check Quantity Integrity
      if (!Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > 1000) {
        itemsAnalysis.push({
          productId: item.productId,
          optionId: item.optionId,
          status: 'INVALID_QUANTITY',
          message: `Kuantitas ${item.quantity} tidak valid (harus berupa bilangan bulat 1 - 1000).`,
          snapshotName: item.productNameSnapshot,
          catalogName: catalogProd.name,
          snapshotOptionLabel: item.optionLabelSnapshot,
          catalogOptionLabel: catalogOption.label,
          quantity: item.quantity,
          snapshotBaseQty: item.baseQty,
          snapshotUnitPrice: item.unitPriceSnapshot,
          snapshotLineTotal: item.lineTotal,
        });
        reasons.push(`Baris ${i + 1}: Kuantitas ${item.quantity} pada item "${catalogProd.name}" tidak valid.`);
        hasInvalidItem = true;
        continue;
      }

      // F. Check Base Quantity Conversion
      const expectedOptionBaseQty = catalogOption.baseQty;
      const expectedTotalBaseQty = expectedOptionBaseQty * item.quantity;
      if (Math.abs(item.baseQty - expectedOptionBaseQty) > 0.0001) {
        itemsAnalysis.push({
          productId: item.productId,
          optionId: item.optionId,
          status: 'BASE_QTY_MISMATCH',
          message: `Konversi unit dasar tidak cocok (snapshot: ${item.baseQty}, katalog: ${expectedOptionBaseQty}).`,
          snapshotName: item.productNameSnapshot,
          catalogName: catalogProd.name,
          snapshotOptionLabel: item.optionLabelSnapshot,
          catalogOptionLabel: catalogOption.label,
          quantity: item.quantity,
          snapshotBaseQty: item.baseQty,
          expectedBaseQty: expectedOptionBaseQty,
          snapshotUnitPrice: item.unitPriceSnapshot,
          catalogUnitPrice: catalogOption.price,
          snapshotLineTotal: item.lineTotal,
        });
        reasons.push(`Baris ${i + 1}: Konversi baseQty tidak cocok untuk "${catalogOption.label}".`);
        hasInvalidItem = true;
        continue;
      }

      // G. Check Product & Option Name Snapshots
      if (item.productNameSnapshot !== catalogProd.name) {
        reasons.push(`Baris ${i + 1}: Nama produk snapshot ("${item.productNameSnapshot}") berbeda dari katalog ("${catalogProd.name}").`);
        hasInvalidItem = true;
      }

      // H. Check Unit Price & Line Total against Live Catalog (Fail-Closed Price Policy)
      const officialUnitPrice = catalogOption.price;
      const expectedLineTotal = officialUnitPrice * item.quantity;

      if (item.unitPriceSnapshot !== officialUnitPrice) {
        itemsAnalysis.push({
          productId: item.productId,
          optionId: item.optionId,
          status: 'PRICE_MISMATCH',
          message: `Harga satuan tidak cocok (snapshot: Rp${item.unitPriceSnapshot.toLocaleString('id-ID')}, katalog resmi: Rp${officialUnitPrice.toLocaleString('id-ID')}).`,
          snapshotName: item.productNameSnapshot,
          catalogName: catalogProd.name,
          snapshotOptionLabel: item.optionLabelSnapshot,
          catalogOptionLabel: catalogOption.label,
          quantity: item.quantity,
          snapshotBaseQty: item.baseQty,
          expectedBaseQty: expectedOptionBaseQty,
          snapshotUnitPrice: item.unitPriceSnapshot,
          catalogUnitPrice: officialUnitPrice,
          snapshotLineTotal: item.lineTotal,
          expectedLineTotal,
        });
        reasons.push(
          `Baris ${i + 1}: Perbedaan harga pada "${catalogProd.name} - ${catalogOption.label}". Snapshot: Rp${item.unitPriceSnapshot}, Katalog: Rp${officialUnitPrice}.`
        );
        hasInvalidItem = true;
        calculatedExpectedSubtotal += expectedLineTotal;
        continue;
      }

      if (item.lineTotal !== expectedLineTotal) {
        itemsAnalysis.push({
          productId: item.productId,
          optionId: item.optionId,
          status: 'PRICE_MISMATCH',
          message: `Line total aritmatika salah (snapshot: Rp${item.lineTotal.toLocaleString('id-ID')}, seharusnya: Rp${expectedLineTotal.toLocaleString('id-ID')}).`,
          snapshotName: item.productNameSnapshot,
          catalogName: catalogProd.name,
          snapshotOptionLabel: item.optionLabelSnapshot,
          catalogOptionLabel: catalogOption.label,
          quantity: item.quantity,
          snapshotBaseQty: item.baseQty,
          expectedBaseQty: expectedOptionBaseQty,
          snapshotUnitPrice: item.unitPriceSnapshot,
          catalogUnitPrice: officialUnitPrice,
          snapshotLineTotal: item.lineTotal,
          expectedLineTotal,
        });
        reasons.push(`Baris ${i + 1}: Line total tidak sesuai perkalian quantity x harga satuan resmi.`);
        hasInvalidItem = true;
        calculatedExpectedSubtotal += expectedLineTotal;
        continue;
      }

      // If all checks pass for this item:
      itemsAnalysis.push({
        productId: item.productId,
        optionId: item.optionId,
        status: 'MATCH',
        message: 'Item terverifikasi cocok dengan katalog resmi.',
        snapshotName: item.productNameSnapshot,
        catalogName: catalogProd.name,
        snapshotOptionLabel: item.optionLabelSnapshot,
        catalogOptionLabel: catalogOption.label,
        quantity: item.quantity,
        snapshotBaseQty: item.baseQty,
        expectedBaseQty: expectedOptionBaseQty,
        snapshotUnitPrice: item.unitPriceSnapshot,
        catalogUnitPrice: officialUnitPrice,
        snapshotLineTotal: item.lineTotal,
        expectedLineTotal,
      });

      calculatedExpectedSubtotal += expectedLineTotal;
    }

    // 4. Financial Totals Re-calculation & Verification
    const subtotalMatch = order.subtotal === calculatedExpectedSubtotal;
    if (!subtotalMatch) {
      reasons.push(
        `Subtotal tidak cocok (Snapshot order: Rp${order.subtotal.toLocaleString('id-ID')}, Hasil hitung katalog: Rp${calculatedExpectedSubtotal.toLocaleString('id-ID')}).`
      );
      hasInvalidItem = true;
    }

    // A. Discount / Coupon Revalidation
    let expectedDiscount = 0;
    let discountVerifiable = true;

    if (order.discountTotal === 0 && !order.couponCode) {
      expectedDiscount = 0;
      discountVerifiable = true;
    } else if (order.couponCode) {
      const couponRes = storeService.validateCoupon(order.couponCode, calculatedExpectedSubtotal);
      if (couponRes.valid) {
        expectedDiscount = couponRes.discount;
        discountVerifiable = true;
      } else {
        reasons.push(`Kupon "${order.couponCode}" tidak dapat divalidasi atau tidak memenuhi syarat: ${couponRes.message}`);
        discountVerifiable = false;
        hasUnverifiableItem = true;
      }
    } else if (order.discountTotal > 0 && !order.couponCode) {
      reasons.push('Terdapat nilai potongan diskon tanpa kode kupon yang dapat diverifikasi.');
      discountVerifiable = false;
      hasUnverifiableItem = true;
    }

    const discountMatch = discountVerifiable && order.discountTotal === expectedDiscount;
    if (!discountMatch && discountVerifiable) {
      reasons.push(
        `Nominal diskon tidak cocok (Snapshot: Rp${order.discountTotal.toLocaleString('id-ID')}, Seharusnya: Rp${expectedDiscount.toLocaleString('id-ID')}).`
      );
      hasInvalidItem = true;
    }

    // B. Delivery Fee Revalidation
    let expectedDeliveryFee = 0;
    let deliveryFeeMatch = true;

    if (options.deliveryFeeVerifiable === false) {
      expectedDeliveryFee = 0;
      deliveryFeeMatch = false;
      hasUnverifiableItem = true;
      reasons.push('Biaya pengantaran tidak dapat diverifikasi dari konfigurasi resmi toko.');
    } else if (order.fulfillmentType === 'pickup') {
      expectedDeliveryFee = 0;
      deliveryFeeMatch = order.deliveryFee === 0;
      if (!deliveryFeeMatch) {
        reasons.push('Pesanan ambil sendiri (pickup) wajib memiliki ongkos kirim Rp0.');
        hasInvalidItem = true;
      }
    } else {
      const freeDeliveryThreshold = options.officialFreeDeliveryThreshold ?? 50000;
      const baseDeliveryFee = options.officialDeliveryFee ?? 5000;
      expectedDeliveryFee = calculatedExpectedSubtotal >= freeDeliveryThreshold ? 0 : baseDeliveryFee;
      deliveryFeeMatch = order.deliveryFee === expectedDeliveryFee;
      if (!deliveryFeeMatch) {
        reasons.push(
          `Ongkos kirim tidak cocok (Snapshot: Rp${order.deliveryFee.toLocaleString('id-ID')}, Seharusnya: Rp${expectedDeliveryFee.toLocaleString('id-ID')}).`
        );
        hasInvalidItem = true;
      }
    }

    // C. Packaging Fee Revalidation
    let expectedPackagingFee = options.officialPackagingFee ?? 0;
    let packagingFeeMatch = true;

    if (options.packagingFeeVerifiable === false) {
      expectedPackagingFee = 0;
      packagingFeeMatch = false;
      hasUnverifiableItem = true;
      reasons.push('Biaya kemasan tidak dapat diverifikasi dari konfigurasi resmi toko.');
    } else {
      const officialTariff = options.officialPackagingFee ?? 0;
      expectedPackagingFee = officialTariff;
      if (order.packagingFee < officialTariff) {
        reasons.push(`Biaya kemasan lebih rendah dari tarif resmi toko (Snapshot: Rp${order.packagingFee}, Tarif resmi: Rp${officialTariff}).`);
        hasInvalidItem = true;
        packagingFeeMatch = false;
      } else if (order.packagingFee > officialTariff) {
        reasons.push(`Biaya kemasan lebih tinggi dari tarif resmi toko (Snapshot: Rp${order.packagingFee}, Tarif resmi: Rp${officialTariff}).`);
        hasInvalidItem = true;
        packagingFeeMatch = false;
      } else {
        packagingFeeMatch = true;
      }
    }

    // D. Grand Total Revalidation
    const expectedGrandTotal = Math.max(
      0,
      calculatedExpectedSubtotal - expectedDiscount + expectedDeliveryFee + expectedPackagingFee
    );
    const grandTotalMatch = order.grandTotal === expectedGrandTotal;
    if (!grandTotalMatch) {
      reasons.push(
        `Grand total akhir tidak cocok dengan penjumlahan komponen (Snapshot: Rp${order.grandTotal.toLocaleString('id-ID')}, Hasil audit: Rp${expectedGrandTotal.toLocaleString('id-ID')}).`
      );
      hasInvalidItem = true;
    }

    // 5. Overall Status Classification
    let overallStatus: 'VALID' | 'INVALID' | 'UNVERIFIABLE' = 'VALID';
    if (hasInvalidItem || reasons.length > 0) {
      if (hasUnverifiableItem) {
        overallStatus = 'UNVERIFIABLE';
      } else {
        overallStatus = 'INVALID';
      }
    } else if (hasUnverifiableItem) {
      overallStatus = 'UNVERIFIABLE';
    }

    const canApprove = overallStatus === 'VALID' && reasons.length === 0;

    return {
      orderId: order.id,
      overallStatus,
      canApprove,
      reasons,
      itemsAnalysis,
      financialSummary: {
        snapshotSubtotal: order.subtotal,
        expectedSubtotal: calculatedExpectedSubtotal,
        subtotalMatch,
        snapshotDiscount: order.discountTotal,
        expectedDiscount,
        discountMatch,
        discountVerifiable,
        snapshotDeliveryFee: order.deliveryFee,
        expectedDeliveryFee,
        deliveryFeeMatch,
        snapshotPackagingFee: order.packagingFee,
        expectedPackagingFee,
        packagingFeeMatch,
        snapshotGrandTotal: order.grandTotal,
        expectedGrandTotal,
        grandTotalMatch,
      },
      auditTimestamp: new Date().toISOString(),
    };
  },

  /**
   * Admin Menyetujui Verifikasi Finansial Pesanan (Transactional & Fresh)
   * - Wajib peran Admin terautentikasi
   * - Menggunakan Firestore runTransaction untuk mencegah race condition
   * - Membaca ulang pesanan dan dokumen produk terkait dalam transaksi (Verification Freshness)
   * - Membatalkan persetujuan jika harga, opsi, atau status berubah sebelum commit
   * - STRICT STOP BOUNDARY: TIDAK memutasi stok fisik, reservedQtyBase, atau ledger akuntansi
   */
  async verifyOrder(
    orderId: string,
    adminNote?: string,
    options?: RevalidateOrderOptions
  ): Promise<void> {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Autentikasi diperlukan untuk memverifikasi pesanan.');
    }

    const orderDocRef = doc(db, 'orders', orderId);

    try {
      await runTransaction(db, async (transaction) => {
        // 1. Transactional read order document
        const orderSnap = await transaction.get(orderDocRef);
        if (!orderSnap.exists()) {
          throw new Error('Dokumen pesanan tidak ditemukan di Firestore.');
        }

        const orderData = orderSnap.data();
        if (orderData.financialVerificationStatus === 'verified_by_admin') {
          throw new Error('Pesanan ini sudah pernah diverifikasi sebelumnya.');
        }
        if (orderData.financialVerificationStatus === 'rejected') {
          throw new Error('Pesanan telah ditolak dan tidak dapat diverifikasi.');
        }
        if (orderData.paymentStatus !== 'paid_simulated') {
          throw new Error(`Status pembayaran adalah "${orderData.paymentStatus}" (Hanya pesanan "paid_simulated" yang dapat diverifikasi).`);
        }
        if (orderData.orderStatus === 'cancelled') {
          throw new Error('Pesanan telah dibatalkan dan tidak dapat diverifikasi.');
        }
        if (orderData.orderStatus === 'completed') {
          throw new Error('Pesanan telah selesai dan tidak dapat diverifikasi ulang.');
        }

        // Check expiration
        const expiresAtMs = orderData.expiresAt?.toMillis
          ? orderData.expiresAt.toMillis()
          : new Date(orderData.expiresAt).getTime();
        if (Date.now() >= expiresAtMs) {
          throw new Error('Pesanan telah melewati batas waktu (kedaluwarsa).');
        }

        // 2. Transactional read of all involved product documents to guarantee freshness
        const items = orderData.items || [];
        const freshProducts: Product[] = [];
        const productSnapMap = new Map<string, any>();

        for (const item of items) {
          if (!productSnapMap.has(item.productId)) {
            const pRef = doc(db, 'products', item.productId);
            const pSnap = await transaction.get(pRef);
            productSnapMap.set(item.productId, pSnap.exists() ? pSnap.data() : null);
          }
        }

        productSnapMap.forEach((data, pId) => {
          if (data) {
            freshProducts.push({
              id: pId,
              name: data.name,
              slug: data.slug,
              description: data.description || '',
              categoryId: data.categoryId,
              imageUrls: data.imageUrls || [],
              costPerBaseUnit: 0,
              baseUnit: data.baseUnit,
              onHandQtyBase: data.onHandQtyBase ?? 0,
              reservedQtyBase: data.reservedQtyBase ?? 0,
              saleOptions: data.saleOptions || [],
              isActive: data.isActive ?? true,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            });
          }
        });

        // 3. Construct Order object from freshly read orderData
        const currentOrder: Order = {
          id: orderSnap.id,
          orderNumber: orderData.orderNumber,
          customerUid: orderData.customerUid,
          customerSnapshot: orderData.customerSnapshot,
          fulfillmentType: orderData.fulfillmentType,
          deliveryAddress: orderData.deliveryAddress,
          customerNote: orderData.customerNote,
          items: orderData.items || [],
          subtotal: orderData.subtotal,
          discountTotal: orderData.discountTotal || 0,
          deliveryFee: orderData.deliveryFee || 0,
          packagingFee: orderData.packagingFee || 0,
          grandTotal: orderData.grandTotal,
          couponCode: orderData.couponCode,
          paymentMethod: orderData.paymentMethod,
          paymentStatus: orderData.paymentStatus,
          orderStatus: orderData.orderStatus,
          financialVerificationStatus: orderData.financialVerificationStatus,
          stockCommitmentStatus: orderData.stockCommitmentStatus,
          isSimulated: orderData.isSimulated,
          createdAt: orderData.createdAt?.toDate?.()?.toISOString() || new Date(orderData.createdAt).toISOString(),
          expiresAt: orderData.expiresAt?.toDate?.()?.toISOString() || new Date(orderData.expiresAt).toISOString(),
        };

        // 4. Revalidate independently against freshly read products
        const audit = await this.revalidateOrder(currentOrder, {
          ...options,
          injectedCatalogProducts: freshProducts,
        });

        if (!audit.canApprove || audit.overallStatus !== 'VALID') {
          throw new Error(`Pesanan TIDAK VALID untuk disetujui: ${audit.reasons.join('; ')}`);
        }

        // 5. Transactional write to commit verification
        transaction.update(orderDocRef, {
          financialVerificationStatus: 'verified_by_admin',
          verifiedAt: serverTimestamp(),
          verifiedBy: currentUser.uid,
          updatedAt: serverTimestamp(),
          adminNote: adminNote?.trim() || 'Terverifikasi secara sah oleh Admin Warung Pojok',
        });
      });
    } catch (err: any) {
      if (
        err.message &&
        (err.message.includes('TIDAK VALID') ||
          err.message.includes('sudah pernah') ||
          err.message.includes('kedaluwarsa') ||
          err.message.includes('dibatalkan') ||
          err.message.includes('status pembayaran'))
      ) {
        throw err;
      }
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  },

  /**
   * Admin Menolak Pesanan yang Tidak Cocok / Mencurigakan
   * - Menandai financialVerificationStatus: 'rejected'
   * - Mengubah orderStatus: 'cancelled'
   * - Mencatat alasan penolakan
   */
  async rejectOrder(orderId: string, rejectionReason: string): Promise<void> {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Autentikasi diperlukan untuk menolak pesanan.');
    }

    if (!rejectionReason || !rejectionReason.trim()) {
      throw new Error('Alasan penolakan pesanan wajib diisi.');
    }

    const orderDocRef = doc(db, 'orders', orderId);

    try {
      await runTransaction(db, async (transaction) => {
        const orderSnap = await transaction.get(orderDocRef);
        if (!orderSnap.exists()) {
          throw new Error('Dokumen pesanan tidak ditemukan di Firestore.');
        }

        const orderData = orderSnap.data();
        if (orderData.orderStatus === 'completed') {
          throw new Error('Pesanan yang sudah selesai (completed) tidak dapat ditolak.');
        }

        transaction.update(orderDocRef, {
          orderStatus: 'cancelled',
          financialVerificationStatus: 'rejected',
          cancelledAt: serverTimestamp(),
          verifiedBy: currentUser.uid,
          updatedAt: serverTimestamp(),
          adminNote: `[Ditolak Admin] ${rejectionReason.trim()}`,
        });
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  },
};
