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
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    return JSON.parse(item);
  } catch (err) {
    console.error(`Error loading key ${key} from localStorage:`, err);
    return fallback;
  }
}

function saveToStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error(`Error saving key ${key} to localStorage:`, err);
  }
}

// Memory cache initialized with local storage
let categories: Category[] = loadFromStorage(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
let products: Product[] = loadFromStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
let orders: Order[] = loadFromStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
let stockMovements: StockMovement[] = loadFromStorage(STORAGE_KEYS.STOCK_MOVEMENTS, []);
let expenses: Expense[] = loadFromStorage(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);
let priceHistories: PriceHistory[] = loadFromStorage(STORAGE_KEYS.PRICE_HISTORIES, INITIAL_PRICE_HISTORIES);
let promotions: Promotion[] = loadFromStorage(STORAGE_KEYS.PROMOTIONS, INITIAL_PROMOTIONS);
let storeSettings: StoreSettings = loadFromStorage(STORAGE_KEYS.SETTINGS, INITIAL_STORE_SETTINGS);

export const storeService = {
  // ================= CATEGORIES =================
  getCategories(): Category[] {
    return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  getCategoryBySlug(slug: string): Category | undefined {
    return categories.find((c) => c.slug === slug);
  },

  saveCategory(cat: Omit<Category, 'id'> & { id?: string }): Category {
    if (cat.id) {
      categories = categories.map((c) => (c.id === cat.id ? { ...c, ...cat } as Category : c));
    } else {
      const newCat: Category = {
        ...cat,
        id: `cat-${Date.now()}`,
        productCount: 0,
      };
      categories.push(newCat);
    }
    saveToStorage(STORAGE_KEYS.CATEGORIES, categories);
    return categories.find((c) => c.slug === cat.slug)!;
  },

  deleteCategory(id: string): boolean {
    categories = categories.filter((c) => c.id !== id);
    saveToStorage(STORAGE_KEYS.CATEGORIES, categories);
    return true;
  },

  // ================= PRODUCTS =================
  getProducts(): Product[] {
    return [...products];
  },

  getProductById(id: string): Product | undefined {
    return products.find((p) => p.id === id);
  },

  getProductBySlug(slug: string): Product | undefined {
    return products.find((p) => p.slug === slug);
  },

  saveProduct(prodData: Partial<Product> & { name: string; categoryId: string }): Product {
    const now = new Date().toISOString();
    if (prodData.id) {
      products = products.map((p) => {
        if (p.id === prodData.id) {
          return {
            ...p,
            ...prodData,
            updatedAt: now,
          } as Product;
        }
        return p;
      });
      saveToStorage(STORAGE_KEYS.PRODUCTS, products);
      return products.find((p) => p.id === prodData.id)!;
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
      saveToStorage(STORAGE_KEYS.PRODUCTS, products);
      return newProduct;
    }
  },

  deleteProduct(id: string): boolean {
    products = products.filter((p) => p.id !== id);
    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
    return true;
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
        const itemHPP = item.costPerBaseUnitSnapshot * item.baseQty * item.quantity;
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
};
