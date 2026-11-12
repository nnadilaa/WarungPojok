export type UserRole = 'customer' | 'admin';

export interface User {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  createdAt: string;
}

export interface BaseUnit {
  code: string; // e.g., 'sachet', 'gram', 'pcs', 'botol', 'karung'
  label: string; // e.g., 'Sachet', 'Gram', 'Pcs', 'Botol', 'Karung'
  precision: number; // e.g., 1 for integer counts
}

export interface SaleOption {
  id: string; // e.g., 'single', 'pack-3', 'renceng-10', '250g', '500g', '1kg'
  label: string; // e.g., '1 Sachet', 'Paket 3 Sachet', '1 Renceng (10 Sachet)'
  description?: string; // e.g., 'Paling pas untuk coba rasa', 'Hemat Rp1.000'
  baseQty: number; // multiplier of base unit
  price: number; // exact selling price for this option
  originalPrice?: number; // strikethrough price if discounted
  badge?: string; // e.g., 'Hemat Rp1.000', 'Favorit Warga', 'Best Value'
  isActive: boolean;
  sortOrder: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  iconName: string;
  description: string;
  productCount?: number;
  isActive: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  brand?: string;
  shortDescription?: string;
  description: string;
  imageUrls: string[];
  baseUnit: BaseUnit;
  onHandQtyBase: number;
  reservedQtyBase: number;
  reorderThreshold?: number; // Batas minimum stok sebelum peringatan restok dipicu
  costPerBaseUnit: number; // HPP per base unit
  saleOptions: SaleOption[];
  isActive: boolean;
  isFeatured?: boolean;
  isPromo?: boolean;
  promoBadge?: string;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  storageInstruction?: string;
  composition?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  optionId: string;
  quantity: number; // quantity of the chosen sale option
  customNote?: string;
  productSnapshot: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string;
    brand?: string;
    baseUnit: BaseUnit;
  };
  optionSnapshot: {
    id: string;
    label: string;
    baseQty: number;
    price: number;
    originalPrice?: number;
  };
}

export type FulfillmentType = 'delivery' | 'pickup';

export type PaymentMethod = 
  | 'bank_transfer_simulated' 
  | 'qris_simulated' 
  | 'cod_simulated';

export type PaymentStatus = 
  | 'pending' 
  | 'paid_simulated' 
  | 'cancelled' 
  | 'expired';

export type OrderStatus = 
  | 'awaiting_confirmation' 
  | 'processing' 
  | 'ready_for_pickup' 
  | 'delivering' 
  | 'completed' 
  | 'cancelled';

export interface OrderItem {
  productId: string;
  productNameSnapshot: string;
  productSlugSnapshot: string;
  imageUrlSnapshot: string;
  optionId: string;
  optionLabelSnapshot: string;
  baseQty: number;
  quantity: number;
  unitPriceSnapshot: number;
  costPerBaseUnitSnapshot?: number;
  lineTotal: number;
  customNote?: string;
}

export type FinancialVerificationStatus = 'unverified' | 'verified_by_admin' | 'rejected';
export type StockCommitmentStatus = 'uncommitted' | 'committed' | 'reversed';

export interface Order {
  id: string;
  orderNumber: string; // e.g., 'WP-20261103-8942'
  customerUid: string;
  customerSnapshot: {
    name: string;
    email: string;
    phone: string;
  };
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  customerNote?: string;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  deliveryFee: number;
  packagingFee: number;
  grandTotal: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  financialVerificationStatus?: FinancialVerificationStatus;
  stockCommitmentStatus?: StockCommitmentStatus;
  isSimulated?: boolean;
  createdAt: string;
  expiresAt: string; // ISO string 15 minutes after createdAt
  paidAt?: string;
  cancelledAt?: string;
  completedAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  updatedAt?: string;
  adminNote?: string;
}

export type StockMovementType = 
  | 'purchase_in'     // Barang Masuk dari Supplier / Pasar
  | 'manual_out'     // Barang Keluar Manual (Rusak / Kadaluarsa / Konsumsi)
  | 'adjustment'     // Penyesuaian Selisih Opname
  | 'reserve'        // Ditahan saat checkout
  | 'release'        // Dilepas saat order batal / expired
  | 'sale_commit';   // Dipotong fisik saat order lunas simulasi

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  movementType: StockMovementType;
  quantityBase: number; // positive or negative
  beforeOnHand: number;
  afterOnHand: number;
  beforeReserved: number;
  afterReserved: number;
  referenceType: 'order' | 'manual' | 'adjustment';
  referenceId: string;
  reason: string;
  actorName: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  category: string; // 'Operasional', 'Listrik & Air', 'Plastik & Kemasan', 'Transportasi', 'Lainnya'
  description: string;
  amount: number;
  expenseDate: string;
  note?: string;
  createdBy: string;
  createdAt: string;
}

export interface PriceHistory {
  id: string;
  productId: string;
  productName: string;
  unitLabel: string;
  oldPrice: number;
  newPrice: number;
  changeAmount: number;
  changeDirection: 'up' | 'down';
  effectiveDate: string;
  note?: string;
  createdAt: string;
}

export interface Promotion {
  id: string;
  code: string;
  name: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minPurchase: number;
  maxDiscount?: number;
  isActive: boolean;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  address: string;
  mapUrl: string;
  whatsappNumber: string;
  openingHours: string;
  deliveryAreaDescription: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  announcementText: string;
  updatedAt: string;
}

export interface SavedAddress {
  id: string;
  userId: string;
  recipientName: string;
  phone: string;
  label: 'Rumah' | 'Kantor' | 'Lainnya' | string;
  province: string;
  city: string;
  district: string; // Kecamatan
  subdistrict: string; // Kelurahan
  postalCode: string;
  streetDetails: string; // Detail jalan, no rumah, RT/RW, patokan
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

