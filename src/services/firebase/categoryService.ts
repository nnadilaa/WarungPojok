import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errorHandler';
import { Category } from '../../types';

const CATEGORIES_COLLECTION = 'categories';

export const firebaseCategoryService = {
  /**
   * Mengambil semua kategori aktif terurut berdasarkan sortOrder
   * Publik (dapat dibaca oleh anonim, customer, maupun admin)
   */
  async getCategories(): Promise<Category[]> {
    try {
      const q = query(collection(db, CATEGORIES_COLLECTION), orderBy('sortOrder', 'asc'));
      const snapshot = await getDocs(q);
      const list: Category[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        list.push({
          id: docSnap.id,
          name: data.name || '',
          slug: data.slug || docSnap.id,
          iconName: data.iconName || 'Package',
          description: data.description || '',
          productCount: data.productCount ?? 0,
          isActive: data.isActive ?? true,
          sortOrder: data.sortOrder ?? 0,
        });
      });
      return list;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, CATEGORIES_COLLECTION);
    }
  },

  /**
   * Mengambil satu kategori berdasarkan slug
   */
  async getCategoryBySlug(slug: string): Promise<Category | null> {
    try {
      const all = await this.getCategories();
      return all.find((c) => c.slug === slug) || null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${CATEGORIES_COLLECTION}/slug/${slug}`);
    }
  },

  /**
   * Mengambil satu kategori berdasarkan ID
   */
  async getCategoryById(id: string): Promise<Category | null> {
    const docPath = `${CATEGORIES_COLLECTION}/${id}`;
    try {
      const snap = await getDoc(doc(db, CATEGORIES_COLLECTION, id));
      if (!snap.exists()) return null;
      const data = snap.data();
      return {
        id: snap.id,
        name: data.name || '',
        slug: data.slug || snap.id,
        iconName: data.iconName || 'Package',
        description: data.description || '',
        productCount: data.productCount ?? 0,
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 0,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  },

  /**
   * Realtime listener untuk kategori
   */
  subscribeCategories(
    callback: (categories: Category[]) => void,
    onError?: (err: unknown) => void
  ): () => void {
    const q = query(collection(db, CATEGORIES_COLLECTION), orderBy('sortOrder', 'asc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const list: Category[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            id: docSnap.id,
            name: data.name || '',
            slug: data.slug || docSnap.id,
            iconName: data.iconName || 'Package',
            description: data.description || '',
            productCount: data.productCount ?? 0,
            isActive: data.isActive ?? true,
            sortOrder: data.sortOrder ?? 0,
          });
        });
        callback(list);
      },
      (error) => {
        if (onError) onError(error);
        handleFirestoreError(error, OperationType.LIST, CATEGORIES_COLLECTION);
      }
    );
  },

  /**
   * Menyimpan / memperbarui kategori (Hanya Admin)
   */
  async saveCategory(cat: Omit<Category, 'id'> & { id?: string }): Promise<Category> {
    const categoryId = cat.id || cat.slug || `cat-${Date.now()}`;
    const docPath = `${CATEGORIES_COLLECTION}/${categoryId}`;
    try {
      const payload: Category = {
        id: categoryId,
        name: cat.name.trim(),
        slug: cat.slug || categoryId,
        iconName: cat.iconName || 'Package',
        description: cat.description || '',
        productCount: cat.productCount ?? 0,
        isActive: cat.isActive ?? true,
        sortOrder: cat.sortOrder ?? 0,
      };

      await setDoc(doc(db, CATEGORIES_COLLECTION, categoryId), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  },

  /**
   * Menghapus kategori (Hanya Admin)
   */
  async deleteCategory(id: string): Promise<void> {
    const docPath = `${CATEGORIES_COLLECTION}/${id}`;
    try {
      await deleteDoc(doc(db, CATEGORIES_COLLECTION, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  },

  /**
   * Migrasi/Seeding Kategori dari data lokal/seed ke Firestore secara idempoten
   * Menggunakan ID deterministik dan tidak menimpa jika sudah ada
   */
  async seedCategoriesIfEmpty(seedList: Category[]): Promise<{ imported: number; skipped: number }> {
    let imported = 0;
    let skipped = 0;

    for (const cat of seedList) {
      const targetId = cat.id;
      const ref = doc(db, CATEGORIES_COLLECTION, targetId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          id: targetId,
          name: cat.name,
          slug: cat.slug,
          iconName: cat.iconName,
          description: cat.description,
          productCount: cat.productCount ?? 0,
          isActive: cat.isActive ?? true,
          sortOrder: cat.sortOrder ?? 0,
        });
        imported++;
      } else {
        skipped++;
      }
    }

    return { imported, skipped };
  },
};
