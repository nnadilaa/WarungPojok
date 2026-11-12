import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errorHandler';

export interface FirestoreCartDoc {
  id?: string;
  productId: string;
  saleOptionId: string;
  quantity: number;
  customNote?: string;
  createdAt: string;
  updatedAt: string;
}

export const firebaseCartService = {
  /**
   * Helper to derive deterministic document ID for a product and sale option
   */
  getCartItemId(productId: string, saleOptionId: string): string {
    return `${productId}_${saleOptionId}`;
  },

  /**
   * Realtime subscription for a customer's cart
   */
  subscribeCart(
    uid: string,
    onUpdate: (items: (FirestoreCartDoc & { id: string })[]) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const cartColRef = collection(db, 'users', uid, 'cart');
    const q = query(cartColRef);

    return onSnapshot(
      q,
      (snapshot) => {
        const items: (FirestoreCartDoc & { id: string })[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as FirestoreCartDoc;
          items.push({
            ...data,
            id: docSnap.id,
          });
        });
        onUpdate(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, `users/${uid}/cart`);
        } catch (wrapped) {
          if (onError && wrapped instanceof Error) {
            onError(wrapped);
          } else {
            console.error('Realtime cart subscription error:', wrapped);
          }
        }
      }
    );
  },

  /**
   * Fetch current items in cart once
   */
  async getCart(uid: string): Promise<(FirestoreCartDoc & { id: string })[]> {
    const path = `users/${uid}/cart`;
    try {
      const snap = await getDocs(collection(db, 'users', uid, 'cart'));
      return snap.docs.map((d) => ({
        ...(d.data() as FirestoreCartDoc),
        id: d.id,
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return [];
    }
  },

  /**
   * Add or increment item in cart
   */
  async addToCart(
    uid: string,
    productId: string,
    saleOptionId: string,
    quantity: number = 1,
    customNote?: string
  ): Promise<void> {
    const cartItemId = this.getCartItemId(productId, saleOptionId);
    const docRef = doc(db, 'users', uid, 'cart', cartItemId);
    const path = `users/${uid}/cart/${cartItemId}`;

    const safeQty = Math.max(1, Math.min(1000, Math.floor(quantity)));
    const now = new Date().toISOString();

    try {
      const existingSnap = await getDoc(docRef);

      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as FirestoreCartDoc;
        const newQty = Math.min(1000, existingData.quantity + safeQty);
        const updatePayload: Record<string, any> = {
          quantity: newQty,
          updatedAt: now,
        };
        if (customNote !== undefined) {
          updatePayload.customNote = customNote.slice(0, 200);
        }

        await updateDoc(docRef, updatePayload);
      } else {
        const createPayload: FirestoreCartDoc = {
          productId,
          saleOptionId,
          quantity: safeQty,
          createdAt: now,
          updatedAt: now,
        };
        if (customNote !== undefined && customNote.trim() !== '') {
          createPayload.customNote = customNote.trim().slice(0, 200);
        }

        await setDoc(docRef, createPayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  /**
   * Update item quantity directly
   */
  async updateQuantity(
    uid: string,
    cartItemId: string,
    quantity: number
  ): Promise<void> {
    const docRef = doc(db, 'users', uid, 'cart', cartItemId);
    const path = `users/${uid}/cart/${cartItemId}`;

    const safeQty = Math.floor(quantity);

    if (safeQty <= 0) {
      return this.removeFromCart(uid, cartItemId);
    }

    try {
      await updateDoc(docRef, {
        quantity: Math.min(1000, safeQty),
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  /**
   * Update custom note on cart item
   */
  async updateNote(
    uid: string,
    cartItemId: string,
    customNote: string
  ): Promise<void> {
    const docRef = doc(db, 'users', uid, 'cart', cartItemId);
    const path = `users/${uid}/cart/${cartItemId}`;

    try {
      await updateDoc(docRef, {
        customNote: (customNote || '').slice(0, 200),
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  /**
   * Remove single item from cart
   */
  async removeFromCart(uid: string, cartItemId: string): Promise<void> {
    const docRef = doc(db, 'users', uid, 'cart', cartItemId);
    const path = `users/${uid}/cart/${cartItemId}`;

    try {
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  /**
   * Clear all items in customer's cart
   */
  async clearCart(uid: string): Promise<void> {
    const path = `users/${uid}/cart`;
    try {
      const snap = await getDocs(collection(db, 'users', uid, 'cart'));
      const deletePromises = snap.docs.map((d) => deleteDoc(d.ref));
      await Promise.all(deletePromises);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
