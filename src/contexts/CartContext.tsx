import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { CartItem, Product, SaleOption } from '../types';
import { useAuth } from './AuthContext';
import { firebaseCartService, FirestoreCartDoc, firebaseProductService } from '../services/firebase';
import { storeService } from '../services/storeService';

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, option: SaleOption, quantity?: number, customNote?: string) => Promise<void> | void;
  updateQuantity: (productId: string, optionId: string, quantity: number) => Promise<void> | void;
  updateNote: (productId: string, optionId: string, customNote: string) => Promise<void> | void;
  removeItem: (productId: string, optionId: string) => Promise<void> | void;
  clearCart: () => Promise<void> | void;
  itemCount: number;
  subtotal: number;
  originalSubtotal: number;
  savingsTotal: number;
  couponCode: string;
  couponDiscount: number;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  freeDeliveryThreshold: number;
  deliveryFee: number;
  packagingFee: number;
  grandTotal: number;
  isLoading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const COUPON_STORAGE_KEY = 'wp_cart_coupon_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, isAuthenticated } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [productsCache, setProductsCache] = useState<Map<string, Product>>(new Map());

  // In-memory guest items for unauthenticated browsing
  const [guestItems, setGuestItems] = useState<CartItem[]>([]);

  const [couponCode, setCouponCode] = useState<string>(() => {
    try {
      return localStorage.getItem(COUPON_STORAGE_KEY) || 'HEMATWARUNG';
    } catch {
      return 'HEMATWARUNG';
    }
  });

  // Track product catalog cache for resolving live prices & metadata
  const loadProductsCache = useCallback(async (): Promise<Map<string, Product>> => {
    try {
      const prods = await firebaseProductService.getProducts();
      const map = new Map<string, Product>();
      prods.forEach((p) => map.set(p.id, p));
      setProductsCache(map);
      return map;
    } catch (err) {
      console.warn('Failed to load products for cart price resolution:', err);
      return productsCache;
    }
  }, [productsCache]);

  // Initial products cache load
  useEffect(() => {
    loadProductsCache();
  }, []);

  // Save/Remove coupon
  useEffect(() => {
    try {
      if (couponCode) {
        localStorage.setItem(COUPON_STORAGE_KEY, couponCode);
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [couponCode]);

  // Realtime subscription to Firestore cart when authenticated
  useEffect(() => {
    if (!isAuthenticated || !currentUser?.uid) {
      // Unauthenticated: Clear authenticated items to ensure zero data leakage
      setItems(guestItems);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    let isCancelled = false;

    // Helper to resolve Firestore docs against live catalog
    const resolveDocsToCartItems = async (
      docs: (FirestoreCartDoc & { id: string })[]
    ) => {
      let catalog = productsCache;
      if (catalog.size === 0) {
        catalog = await loadProductsCache();
      }

      const resolved: CartItem[] = [];

      for (const doc of docs) {
        const prod = catalog.get(doc.productId);
        if (!prod) {
          // If not in cache, fallback graceful snapshot
          resolved.push({
            productId: doc.productId,
            optionId: doc.saleOptionId,
            quantity: doc.quantity,
            customNote: doc.customNote || '',
            productSnapshot: {
              id: doc.productId,
              name: 'Produk Sembako',
              slug: doc.productId,
              imageUrl: '',
              baseUnit: { code: 'pcs', label: 'Pcs', precision: 1 },
            },
            optionSnapshot: {
              id: doc.saleOptionId,
              label: 'Satuan',
              baseQty: 1,
              price: 0,
            },
          });
          continue;
        }

        const opt = prod.saleOptions.find((o) => o.id === doc.saleOptionId) || prod.saleOptions[0];

        resolved.push({
          productId: prod.id,
          optionId: opt ? opt.id : doc.saleOptionId,
          quantity: doc.quantity,
          customNote: doc.customNote || '',
          productSnapshot: {
            id: prod.id,
            name: prod.name,
            slug: prod.slug,
            imageUrl: prod.imageUrls[0] || '',
            brand: prod.brand,
            baseUnit: prod.baseUnit,
          },
          optionSnapshot: {
            id: opt ? opt.id : doc.saleOptionId,
            label: opt ? opt.label : 'Satuan',
            baseQty: opt ? opt.baseQty : 1,
            price: opt ? opt.price : 0,
            originalPrice: opt?.originalPrice,
          },
        });
      }

      if (!isCancelled) {
        setItems(resolved);
        setIsLoading(false);
      }
    };

    const unsubscribe = firebaseCartService.subscribeCart(
      currentUser.uid,
      (cartDocs) => {
        resolveDocsToCartItems(cartDocs);
      },
      (error) => {
        console.error('Firestore Cart listener error:', error);
        setIsLoading(false);
      }
    );

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, [currentUser?.uid, isAuthenticated, loadProductsCache]);

  const addToCart = async (
    product: Product,
    option: SaleOption,
    quantity: number = 1,
    customNote?: string
  ) => {
    if (isAuthenticated && currentUser?.uid) {
      await firebaseCartService.addToCart(
        currentUser.uid,
        product.id,
        option.id,
        quantity,
        customNote
      );
    } else {
      // Guest in-memory cart
      setGuestItems((prev) => {
        const existingIdx = prev.findIndex(
          (i) => i.productId === product.id && i.optionId === option.id
        );
        let updated: CartItem[];
        if (existingIdx > -1) {
          updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            quantity: Math.min(1000, updated[existingIdx].quantity + quantity),
            customNote: customNote !== undefined ? customNote : updated[existingIdx].customNote,
          };
        } else {
          updated = [
            ...prev,
            {
              productId: product.id,
              optionId: option.id,
              quantity: Math.min(1000, Math.max(1, quantity)),
              customNote: customNote || '',
              productSnapshot: {
                id: product.id,
                name: product.name,
                slug: product.slug,
                imageUrl: product.imageUrls[0] || '',
                brand: product.brand,
                baseUnit: product.baseUnit,
              },
              optionSnapshot: {
                id: option.id,
                label: option.label,
                baseQty: option.baseQty,
                price: option.price,
                originalPrice: option.originalPrice,
              },
            },
          ];
        }
        setItems(updated);
        return updated;
      });
    }
  };

  const updateQuantity = async (productId: string, optionId: string, quantity: number) => {
    if (isAuthenticated && currentUser?.uid) {
      const cartItemId = firebaseCartService.getCartItemId(productId, optionId);
      await firebaseCartService.updateQuantity(currentUser.uid, cartItemId, quantity);
    } else {
      setGuestItems((prev) => {
        let updated: CartItem[];
        if (quantity <= 0) {
          updated = prev.filter((i) => !(i.productId === productId && i.optionId === optionId));
        } else {
          updated = prev.map((i) =>
            i.productId === productId && i.optionId === optionId
              ? { ...i, quantity: Math.min(1000, quantity) }
              : i
          );
        }
        setItems(updated);
        return updated;
      });
    }
  };

  const updateNote = async (productId: string, optionId: string, customNote: string) => {
    if (isAuthenticated && currentUser?.uid) {
      const cartItemId = firebaseCartService.getCartItemId(productId, optionId);
      await firebaseCartService.updateNote(currentUser.uid, cartItemId, customNote);
    } else {
      setGuestItems((prev) => {
        const updated = prev.map((i) =>
          i.productId === productId && i.optionId === optionId
            ? { ...i, customNote: (customNote || '').slice(0, 200) }
            : i
        );
        setItems(updated);
        return updated;
      });
    }
  };

  const removeItem = async (productId: string, optionId: string) => {
    if (isAuthenticated && currentUser?.uid) {
      const cartItemId = firebaseCartService.getCartItemId(productId, optionId);
      await firebaseCartService.removeFromCart(currentUser.uid, cartItemId);
    } else {
      setGuestItems((prev) => {
        const updated = prev.filter((i) => !(i.productId === productId && i.optionId === optionId));
        setItems(updated);
        return updated;
      });
    }
  };

  const clearCart = async () => {
    if (isAuthenticated && currentUser?.uid) {
      await firebaseCartService.clearCart(currentUser.uid);
    } else {
      setGuestItems([]);
      setItems([]);
    }
    setCouponCode('');
  };

  // Dynamically calculated financial metrics from live prices
  const currentItems = isAuthenticated ? items : guestItems;
  const itemCount = currentItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = currentItems.reduce(
    (sum, item) => sum + (item.optionSnapshot?.price || 0) * item.quantity,
    0
  );
  const originalSubtotal = currentItems.reduce((sum, item) => {
    const origPrice = item.optionSnapshot?.originalPrice || item.optionSnapshot?.price || 0;
    return sum + origPrice * item.quantity;
  }, 0);
  const promoSavings = Math.max(0, originalSubtotal - subtotal);

  const freeDeliveryThreshold = 127500;
  const baseDeliveryFee = 5000;
  const isFreeDelivery = subtotal >= freeDeliveryThreshold;
  const deliveryFee = currentItems.length === 0 ? 0 : isFreeDelivery ? 0 : baseDeliveryFee;
  const packagingFee = 0;

  // Coupon calculation
  let couponDiscount = 0;
  if (couponCode && subtotal > 0) {
    const val = storeService.validateCoupon(couponCode, subtotal);
    if (val.valid) {
      couponDiscount = val.discount;
    }
  }

  const savingsTotal = promoSavings + couponDiscount;
  const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryFee + packagingFee);

  const applyCoupon = (code: string) => {
    const val = storeService.validateCoupon(code, subtotal);
    if (val.valid) {
      setCouponCode(code.trim().toUpperCase());
      return { success: true, message: val.message };
    }
    return { success: false, message: val.message };
  };

  const removeCoupon = () => {
    setCouponCode('');
  };

  return (
    <CartContext.Provider
      value={{
        items: currentItems,
        addToCart,
        updateQuantity,
        updateNote,
        removeItem,
        clearCart,
        itemCount,
        subtotal,
        originalSubtotal,
        savingsTotal,
        couponCode,
        couponDiscount,
        applyCoupon,
        removeCoupon,
        freeDeliveryThreshold,
        deliveryFee,
        packagingFee,
        grandTotal,
        isLoading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
