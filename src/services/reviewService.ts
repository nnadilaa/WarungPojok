export interface ProductReview {
  id: string;
  orderId: string;
  orderNumber: string;
  productId: string;
  productName: string;
  productImage: string;
  userId?: string;
  userName: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
}

const STORAGE_KEY = 'wp_reviews_v1';

const INITIAL_REVIEWS: ProductReview[] = [
  {
    id: 'rev-1',
    orderId: 'ord-20261028-0041',
    orderNumber: 'WP-20261028-0041',
    productId: 'prod-telur-ayam-1kg',
    productName: 'Telur Ayam Ras Fresh',
    productImage: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=600&auto=format&fit=crop&q=80',
    userName: 'Nadila Safitri',
    rating: 5,
    comment: 'Telurnya segar banget, tidak ada yang retak atau pecah saat kurir antar ke teras rumah. Puas belanja di WarungPojok!',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: 'rev-2',
    orderId: 'ord-20261028-0041',
    orderNumber: 'WP-20261028-0041',
    productId: 'prod-roti-tawar',
    productName: 'Roti Tawar Kupas Lembut',
    productImage: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80',
    userName: 'Nadila Safitri',
    rating: 5,
    comment: 'Rotinya masih sangat empuk dan tanggal kadaluarsa masih jauh. Kemasan rapi.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
];

function loadReviews(): ProductReview[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveReviews(INITIAL_REVIEWS);
      return INITIAL_REVIEWS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error loading reviews:', err);
    return INITIAL_REVIEWS;
  }
}

function saveReviews(data: ProductReview[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Error saving reviews:', err);
  }
}

let reviewCache: ProductReview[] = loadReviews();

export const reviewService = {
  getReviews(): ProductReview[] {
    return [...reviewCache].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  getReviewsByProductId(productId: string): ProductReview[] {
    return reviewCache.filter((r) => r.productId === productId);
  },

  getReviewsByOrderId(orderId: string): ProductReview[] {
    return reviewCache.filter((r) => r.orderId === orderId);
  },

  hasUserReviewedProductInOrder(orderId: string, productId: string): boolean {
    return reviewCache.some((r) => r.orderId === orderId && r.productId === productId);
  },

  submitReview(review: Omit<ProductReview, 'id' | 'createdAt'>): ProductReview {
    const newRev: ProductReview = {
      ...review,
      id: `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
    };
    reviewCache = [newRev, ...reviewCache];
    saveReviews(reviewCache);
    return newRev;
  },
};
