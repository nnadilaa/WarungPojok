import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errorHandler';
import { Product, SaleOption, BaseUnit } from '../../types';
import { INITIAL_PRODUCTS } from '../../data/seedData';

const PRODUCTS_COLLECTION = 'products';
const PRIVATE_METADATA_SUBCOLLECTION = 'private_metadata';
const ACCOUNTING_DOC_ID = 'accounting';

export interface ProductPrivateMetadata {
  productId: string;
  costPerBaseUnit: number;
  reorderThreshold: number;
  updatedAt: string;
}

export const firebaseProductService = {
  /**
   * Mengambil semua produk aktif/publik dari Firestore
   * Catatan Keamanan: costPerBaseUnit dan reorderThreshold TIDAK PERNAH tersimpan di dokumen publik ini.
   */
  async getProducts(): Promise<Product[]> {
    try {
      const q = query(collection(db, PRODUCTS_COLLECTION), orderBy('name', 'asc'));
      const snapshot = await getDocs(q);
      const list: Product[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        list.push({
          id: docSnap.id,
          name: data.name || '',
          slug: data.slug || docSnap.id,
          categoryId: data.categoryId || '',
          brand: data.brand || '',
          shortDescription: data.shortDescription || '',
          description: data.description || '',
          imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
          baseUnit: data.baseUnit as BaseUnit,
          onHandQtyBase: data.onHandQtyBase ?? 0,
          reservedQtyBase: data.reservedQtyBase ?? 0,
          costPerBaseUnit: 0, // Nilai default aman untuk publik; HPP privat diisolasi di subkoleksi admin
          reorderThreshold: 15,
          saleOptions: Array.isArray(data.saleOptions) ? (data.saleOptions as SaleOption[]) : [],
          isActive: data.isActive ?? true,
          isFeatured: !!data.isFeatured,
          isPromo: !!data.isPromo,
          promoBadge: data.promoBadge,
          rating: data.rating,
          reviewCount: data.reviewCount,
          soldCount: data.soldCount,
          storageInstruction: data.storageInstruction,
          composition: data.composition,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        });
      });
      if (list.length === 0) {
        return INITIAL_PRODUCTS.map((p) => ({
          ...p,
          costPerBaseUnit: 0,
        }));
      }
      return list;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
    }
  },

  /**
   * Mengambil satu produk berdasarkan ID
   */
  async getProductById(id: string): Promise<Product | null> {
    const docPath = `${PRODUCTS_COLLECTION}/${id}`;
    try {
      const snap = await getDoc(doc(db, PRODUCTS_COLLECTION, id));
      if (!snap.exists()) {
        const fallback = INITIAL_PRODUCTS.find((p) => p.id === id);
        if (fallback) {
          return { ...fallback, costPerBaseUnit: 0 };
        }
        return null;
      }
      const data = snap.data();
      return {
        id: snap.id,
        name: data.name || '',
        slug: data.slug || snap.id,
        categoryId: data.categoryId || '',
        brand: data.brand || '',
        shortDescription: data.shortDescription || '',
        description: data.description || '',
        imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
        baseUnit: data.baseUnit as BaseUnit,
        onHandQtyBase: data.onHandQtyBase ?? 0,
        reservedQtyBase: data.reservedQtyBase ?? 0,
        costPerBaseUnit: 0,
        reorderThreshold: 15,
        saleOptions: Array.isArray(data.saleOptions) ? (data.saleOptions as SaleOption[]) : [],
        isActive: data.isActive ?? true,
        isFeatured: !!data.isFeatured,
        isPromo: !!data.isPromo,
        promoBadge: data.promoBadge,
        rating: data.rating,
        reviewCount: data.reviewCount,
        soldCount: data.soldCount,
        storageInstruction: data.storageInstruction,
        composition: data.composition,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  },

  /**
   * Mengambil produk berdasarkan slug
   */
  async getProductBySlug(slug: string): Promise<Product | null> {
    try {
      const q = query(collection(db, PRODUCTS_COLLECTION), where('slug', '==', slug));
      const snap = await getDocs(q);
      if (snap.empty) return null;
      const docSnap = snap.docs[0];
      const data = docSnap.data();
      return {
        id: docSnap.id,
        name: data.name || '',
        slug: data.slug || docSnap.id,
        categoryId: data.categoryId || '',
        brand: data.brand || '',
        shortDescription: data.shortDescription || '',
        description: data.description || '',
        imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
        baseUnit: data.baseUnit as BaseUnit,
        onHandQtyBase: data.onHandQtyBase ?? 0,
        reservedQtyBase: data.reservedQtyBase ?? 0,
        costPerBaseUnit: 0,
        reorderThreshold: 15,
        saleOptions: Array.isArray(data.saleOptions) ? (data.saleOptions as SaleOption[]) : [],
        isActive: data.isActive ?? true,
        isFeatured: !!data.isFeatured,
        isPromo: !!data.isPromo,
        promoBadge: data.promoBadge,
        rating: data.rating,
        reviewCount: data.reviewCount,
        soldCount: data.soldCount,
        storageInstruction: data.storageInstruction,
        composition: data.composition,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${PRODUCTS_COLLECTION}/slug/${slug}`);
    }
  },

  /**
   * Mengambil data privat HPP dan batas restok produk (Khusus Administrator)
   * Jalur: /products/{productId}/private_metadata/accounting
   */
  async getPrivateProductMetadata(productId: string): Promise<ProductPrivateMetadata | null> {
    const docPath = `${PRODUCTS_COLLECTION}/${productId}/${PRIVATE_METADATA_SUBCOLLECTION}/${ACCOUNTING_DOC_ID}`;
    try {
      const snap = await getDoc(doc(db, PRODUCTS_COLLECTION, productId, PRIVATE_METADATA_SUBCOLLECTION, ACCOUNTING_DOC_ID));
      if (!snap.exists()) return null;
      const data = snap.data();
      return {
        productId,
        costPerBaseUnit: Number(data.costPerBaseUnit) || 0,
        reorderThreshold: Number(data.reorderThreshold) || 15,
        updatedAt: data.updatedAt || new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  },

  /**
   * Mengambil produk lengkap beserta metadata privat HPP jika akun adalah admin
   */
  async getProductWithPrivateMetadata(id: string): Promise<Product | null> {
    const product = await this.getProductById(id);
    if (!product) return null;
    try {
      const privateMeta = await this.getPrivateProductMetadata(id);
      if (privateMeta) {
        product.costPerBaseUnit = privateMeta.costPerBaseUnit;
        product.reorderThreshold = privateMeta.reorderThreshold;
      }
    } catch {
      // Jika non-admin atau belum dibuat, pertahankan nilai publik aman
    }
    return product;
  },

  /**
   * Realtime listener untuk katalog produk
   */
  subscribeProducts(
    callback: (products: Product[]) => void,
    onError?: (err: unknown) => void
  ): () => void {
    const q = query(collection(db, PRODUCTS_COLLECTION), orderBy('name', 'asc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const list: Product[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            id: docSnap.id,
            name: data.name || '',
            slug: data.slug || docSnap.id,
            categoryId: data.categoryId || '',
            brand: data.brand || '',
            shortDescription: data.shortDescription || '',
            description: data.description || '',
            imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
            baseUnit: data.baseUnit as BaseUnit,
            onHandQtyBase: data.onHandQtyBase ?? 0,
            reservedQtyBase: data.reservedQtyBase ?? 0,
            costPerBaseUnit: 0,
            reorderThreshold: 15,
            saleOptions: Array.isArray(data.saleOptions) ? (data.saleOptions as SaleOption[]) : [],
            isActive: data.isActive ?? true,
            isFeatured: !!data.isFeatured,
            isPromo: !!data.isPromo,
            promoBadge: data.promoBadge,
            rating: data.rating,
            reviewCount: data.reviewCount,
            soldCount: data.soldCount,
            storageInstruction: data.storageInstruction,
            composition: data.composition,
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt || new Date().toISOString(),
          });
        });
        callback(list);
      },
      (error) => {
        if (onError) onError(error);
        handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
      }
    );
  },

  /**
   * Menyimpan atau memperbarui produk
   * Mematuhi sepenuhnya aturan Security Rules:
   * 1. Dokumen publik /products/{productId} TIDAK memuat costPerBaseUnit atau reorderThreshold
   * 2. Pada update biasa, onHandQtyBase tidak boleh berubah (Jalur 1: Update Katalog Biasa)
   * 3. costPerBaseUnit dan reorderThreshold disimpan ke subkoleksi privat /private_metadata/accounting
   */
  async saveProduct(
    prodData: Partial<Product> & { name: string; categoryId: string },
    isEdit: boolean
  ): Promise<Product> {
    const now = new Date().toISOString();
    const productId = prodData.id || `prod-${Date.now()}`;
    const docPath = `${PRODUCTS_COLLECTION}/${productId}`;

    try {
      const slug =
        prodData.slug ||
        prodData.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '');

      const baseUnit: BaseUnit = prodData.baseUnit || { code: 'pcs', label: 'Pcs', precision: 1 };
      const saleOptions: SaleOption[] =
        prodData.saleOptions && prodData.saleOptions.length > 0
          ? prodData.saleOptions
          : [{ id: 'opt-1', label: '1 Satuan', baseQty: 1, price: 5000, isActive: true, sortOrder: 1 }];

      const imageUrls =
        prodData.imageUrls && prodData.imageUrls.length > 0
          ? prodData.imageUrls
          : ['https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&auto=format&fit=crop&q=80'];

      if (isEdit && prodData.id) {
        // Ambil data produk yang ada di Firestore untuk menjamin onHandQtyBase tidak berubah
        const existingSnap = await getDoc(doc(db, PRODUCTS_COLLECTION, prodData.id));
        if (!existingSnap.exists()) {
          throw new Error(`Produk dengan ID ${prodData.id} tidak ditemukan.`);
        }
        const existingData = existingSnap.data();

        // JALUR 1 SECURITY RULES: Update katalog biasa
        // onHandQtyBase harus persis sama dengan resource.data.onHandQtyBase
        const updatePayload: Record<string, any> = {
          id: prodData.id,
          name: prodData.name.trim(),
          slug,
          categoryId: prodData.categoryId,
          brand: prodData.brand?.trim() || '',
          shortDescription: prodData.shortDescription?.trim() || '',
          description: prodData.description?.trim() || '',
          imageUrls,
          baseUnit,
          onHandQtyBase: existingData.onHandQtyBase, // Integritas stok terjaga
          reservedQtyBase: existingData.reservedQtyBase ?? 0,
          saleOptions,
          isActive: prodData.isActive ?? true,
          isFeatured: prodData.isFeatured ?? false,
          isPromo: prodData.isPromo ?? false,
          updatedAt: now,
        };

        if (prodData.promoBadge) updatePayload.promoBadge = prodData.promoBadge;
        if (prodData.storageInstruction) updatePayload.storageInstruction = prodData.storageInstruction;
        if (prodData.composition) updatePayload.composition = prodData.composition;
        if (existingData.rating !== undefined) updatePayload.rating = existingData.rating;
        if (existingData.reviewCount !== undefined) updatePayload.reviewCount = existingData.reviewCount;
        if (existingData.soldCount !== undefined) updatePayload.soldCount = existingData.soldCount;

        await updateDoc(doc(db, PRODUCTS_COLLECTION, prodData.id), updatePayload);

        // Simpan / perbarui subkoleksi privat HPP
        if (prodData.costPerBaseUnit !== undefined || prodData.reorderThreshold !== undefined) {
          await setDoc(
            doc(db, PRODUCTS_COLLECTION, prodData.id, PRIVATE_METADATA_SUBCOLLECTION, ACCOUNTING_DOC_ID),
            {
              productId: prodData.id,
              costPerBaseUnit: Number(prodData.costPerBaseUnit) || 0,
              reorderThreshold: Number(prodData.reorderThreshold) || 15,
              updatedAt: now,
            }
          );
        }

        return {
          ...updatePayload,
          costPerBaseUnit: Number(prodData.costPerBaseUnit) || 0,
          reorderThreshold: Number(prodData.reorderThreshold) || 15,
          createdAt: existingData.createdAt,
        } as Product;
      } else {
        // CREATE PRODUK BARU
        // Strict allowlist: id, name, slug, categoryId, baseUnit, onHandQtyBase, saleOptions, isActive, createdAt, updatedAt
        const initialOnHand = Number(prodData.onHandQtyBase) >= 0 ? Number(prodData.onHandQtyBase) : 0;

        const createPayload: Record<string, any> = {
          id: productId,
          name: prodData.name.trim(),
          slug,
          categoryId: prodData.categoryId,
          brand: prodData.brand?.trim() || '',
          shortDescription: prodData.shortDescription?.trim() || '',
          description: prodData.description?.trim() || '',
          imageUrls,
          baseUnit,
          onHandQtyBase: initialOnHand,
          reservedQtyBase: 0,
          saleOptions,
          isActive: prodData.isActive ?? true,
          isFeatured: prodData.isFeatured ?? false,
          isPromo: prodData.isPromo ?? false,
          createdAt: now,
          updatedAt: now,
        };

        if (prodData.promoBadge) createPayload.promoBadge = prodData.promoBadge;
        if (prodData.storageInstruction) createPayload.storageInstruction = prodData.storageInstruction;
        if (prodData.composition) createPayload.composition = prodData.composition;

        await setDoc(doc(db, PRODUCTS_COLLECTION, productId), createPayload);

        // Simpan subkoleksi privat HPP
        await setDoc(
          doc(db, PRODUCTS_COLLECTION, productId, PRIVATE_METADATA_SUBCOLLECTION, ACCOUNTING_DOC_ID),
          {
            productId,
            costPerBaseUnit: Number(prodData.costPerBaseUnit) || 0,
            reorderThreshold: Number(prodData.reorderThreshold) || 15,
            updatedAt: now,
          }
        );

        return {
          ...createPayload,
          costPerBaseUnit: Number(prodData.costPerBaseUnit) || 0,
          reorderThreshold: Number(prodData.reorderThreshold) || 15,
        } as Product;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  },

  /**
   * Menghapus produk dan subkoleksi privatnya (Khusus Administrator)
   */
  async deleteProduct(id: string): Promise<void> {
    const docPath = `${PRODUCTS_COLLECTION}/${id}`;
    try {
      // Hapus dokumen privat terlebih dahulu jika ada
      try {
        await deleteDoc(doc(db, PRODUCTS_COLLECTION, id, PRIVATE_METADATA_SUBCOLLECTION, ACCOUNTING_DOC_ID));
      } catch {
        // Abaikan jika tidak ada
      }
      // Hapus dokumen utama
      await deleteDoc(doc(db, PRODUCTS_COLLECTION, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  },

  /**
   * Migrasi/Seeding Produk dari data lokal/seed ke Firestore secara idempoten
   * Memisahkan data publik dan metadata privat HPP
   */
  async seedProductsIfEmpty(seedList: Product[]): Promise<{ imported: number; skipped: number }> {
    let imported = 0;
    let skipped = 0;
    const now = new Date().toISOString();

    for (const p of seedList) {
      const targetId = p.id;
      const ref = doc(db, PRODUCTS_COLLECTION, targetId);
      const snap = await getDoc(ref);

      if (!snap.exists()) {
        const publicPayload: Record<string, any> = {
          id: targetId,
          name: p.name,
          slug: p.slug,
          categoryId: p.categoryId,
          brand: p.brand || '',
          shortDescription: p.shortDescription || '',
          description: p.description || '',
          imageUrls: p.imageUrls && p.imageUrls.length > 0 ? p.imageUrls : [],
          baseUnit: p.baseUnit,
          onHandQtyBase: p.onHandQtyBase ?? 0,
          reservedQtyBase: p.reservedQtyBase ?? 0,
          saleOptions: p.saleOptions,
          isActive: p.isActive ?? true,
          isFeatured: !!p.isFeatured,
          isPromo: !!p.isPromo,
          createdAt: p.createdAt || now,
          updatedAt: p.updatedAt || now,
        };

        if (p.promoBadge) publicPayload.promoBadge = p.promoBadge;
        if (p.rating !== undefined) publicPayload.rating = p.rating;
        if (p.reviewCount !== undefined) publicPayload.reviewCount = p.reviewCount;
        if (p.soldCount !== undefined) publicPayload.soldCount = p.soldCount;
        if (p.storageInstruction) publicPayload.storageInstruction = p.storageInstruction;
        if (p.composition) publicPayload.composition = p.composition;

        // Tulis dokumen publik produk
        await setDoc(ref, publicPayload);

        // Tulis dokumen privat HPP
        const privateRef = doc(db, PRODUCTS_COLLECTION, targetId, PRIVATE_METADATA_SUBCOLLECTION, ACCOUNTING_DOC_ID);
        await setDoc(privateRef, {
          productId: targetId,
          costPerBaseUnit: p.costPerBaseUnit ?? 0,
          reorderThreshold: p.reorderThreshold ?? 15,
          updatedAt: now,
        });

        imported++;
      } else {
        skipped++;
      }
    }

    return { imported, skipped };
  },
};
