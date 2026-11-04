import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartItem, Product, SaleOption } from '../types';
import { storeService } from '../services/storeService';

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, option: SaleOption, quantity?: number, customNote?: string) => void;
  updateQuantity: (productId: string, optionId: string, quantity: number) => void;
  updateNote: (productId: string, optionId: string, customNote: string) => void;
  removeItem: (productId: string, optionId: string) => void;
  clearCart: () => void;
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
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'wp_cart_items_v1';
const COUPON_STORAGE_KEY = 'wp_cart_coupon_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    // Initial demo items matching the reference cart screenshot!
    return [
      {
        productId: 'prod-kopi-luwak-white',
        optionId: 'opt-renceng10',
        quantity: 1,
        customNote: '',
        productSnapshot: {
          id: 'prod-kopi-luwak-white',
          name: 'Kopi Luwak White Koffie Original Sachet (20g)',
          slug: 'kopi-luwak-white-koffie-original-sachet',
          imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80',
          brand: 'Luwak White Koffie',
          baseUnit: { code: 'sachet', label: 'Sachet', precision: 1 },
        },
        optionSnapshot: {
          id: 'opt-renceng10',
          label: 'Paket: 1 Renceng (10 Sachet)',
          baseQty: 10,
          price: 15000,
          originalPrice: 20000,
        },
      },
      {
        productId: 'prod-beras-ramos-5kg',
        optionId: 'opt-karung5kg',
        quantity: 1,
        customNote: '',
        productSnapshot: {
          id: 'prod-beras-ramos-5kg',
          name: 'Beras Ramos Setra Pulen 5kg',
          slug: 'beras-ramos-setra-pulen-5kg',
          imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80',
          brand: 'Ramos Setra',
          baseUnit: { code: 'kg', label: 'Kg', precision: 1 },
        },
        optionSnapshot: {
          id: 'opt-karung5kg',
          label: 'Kemasan Karung Higienis 5kg',
          baseQty: 5,
          price: 69500,
          originalPrice: 76000,
        },
      },
      {
        productId: 'prod-telur-ayam-ras',
        optionId: 'opt-1kg',
        quantity: 1,
        customNote: 'Pilih yang utuh dan tidak retak ya mamah',
        productSnapshot: {
          id: 'prod-telur-ayam-ras',
          name: 'Telur Ayam Ras Fresh (Pilihan 1 Kg / ±16 butir)',
          slug: 'telur-ayam-ras-fresh-pilihan',
          imageUrl: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=600&auto=format&fit=crop&q=80',
          brand: 'Peternak Lokal',
          baseUnit: { code: 'gram', label: 'Gram', precision: 1 },
        },
        optionSnapshot: {
          id: 'opt-1kg',
          label: 'Timbangan Pas & Telur Segar Pilihan (1 Kg)',
          baseQty: 1000,
          price: 28000,
          originalPrice: 29500,
        },
      },
    ];
  });

  const [couponCode, setCouponCode] = useState<string>(() => {
    try {
      return localStorage.getItem(COUPON_STORAGE_KEY) || 'HEMATWARUNG';
    } catch {
      return 'HEMATWARUNG';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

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

  const addToCart = (product: Product, option: SaleOption, quantity: number = 1, customNote?: string) => {
    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.productId === product.id && item.optionId === option.id
      );

      if (existingIndex > -1) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + quantity,
          customNote: customNote !== undefined ? customNote : next[existingIndex].customNote,
        };
        return next;
      }

      const newItem: CartItem = {
        productId: product.id,
        optionId: option.id,
        quantity,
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
      };

      return [...prev, newItem];
    });
  };

  const updateQuantity = (productId: string, optionId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId, optionId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId && item.optionId === optionId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const updateNote = (productId: string, optionId: string, customNote: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId && item.optionId === optionId
          ? { ...item, customNote }
          : item
      )
    );
  };

  const removeItem = (productId: string, optionId: string) => {
    setItems((prev) => prev.filter((item) => !(item.productId === productId && item.optionId === optionId)));
  };

  const clearCart = () => {
    setItems([]);
    setCouponCode('');
  };

  // Calculations
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.optionSnapshot.price * item.quantity, 0);
  const originalSubtotal = items.reduce((sum, item) => {
    const origPrice = item.optionSnapshot.originalPrice || item.optionSnapshot.price;
    return sum + origPrice * item.quantity;
  }, 0);
  const promoSavings = Math.max(0, originalSubtotal - subtotal);

  const settings = storeService.getSettings();
  const freeDeliveryThreshold = 127500; // As depicted in the cart reference UI (Rp127.500)
  const baseDeliveryFee = 5000;
  const isFreeDelivery = subtotal >= freeDeliveryThreshold;
  const deliveryFee = items.length === 0 ? 0 : isFreeDelivery ? 0 : baseDeliveryFee;
  const packagingFee = 0; // Gratis Kemasan Ramah Lingkungan

  // Coupon calculation
  let couponDiscount = 0;
  if (couponCode) {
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
        items,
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
