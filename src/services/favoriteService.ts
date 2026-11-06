import { Product } from '../types';
import { storeService } from './storeService';

export interface FavoriteItem {
  id: string;
  userId: string;
  productId: string;
  createdAt: string;
}

const STORAGE_KEY = 'wp_favorites_v1';
const FAVORITES_EVENT = 'wp_favorites_changed';

class FavoriteService {
  private getAll(): FavoriteItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  private saveAll(items: FavoriteItem[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      window.dispatchEvent(new CustomEvent(FAVORITES_EVENT));
    } catch (err) {
      console.error('Failed to save favorites to localStorage', err);
    }
  }

  public getFavoriteIds(userId: string): string[] {
    if (!userId) return [];
    return this.getAll()
      .filter((fav) => fav.userId === userId)
      .map((fav) => fav.productId);
  }

  public isFavorite(userId: string, productId: string): boolean {
    if (!userId || !productId) return false;
    return this.getAll().some((fav) => fav.userId === userId && fav.productId === productId);
  }

  public addFavorite(userId: string, productId: string): void {
    if (!userId || !productId) return;
    const current = this.getAll();
    if (current.some((fav) => fav.userId === userId && fav.productId === productId)) return;

    const newFav: FavoriteItem = {
      id: `fav-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      userId,
      productId,
      createdAt: new Date().toISOString(),
    };

    this.saveAll([...current, newFav]);
  }

  public removeFavorite(userId: string, productId: string): void {
    if (!userId || !productId) return;
    const current = this.getAll();
    const filtered = current.filter((fav) => !(fav.userId === userId && fav.productId === productId));
    this.saveAll(filtered);
  }

  public toggleFavorite(userId: string, productId: string): boolean {
    if (!userId || !productId) return false;
    const isFav = this.isFavorite(userId, productId);
    if (isFav) {
      this.removeFavorite(userId, productId);
      return false;
    } else {
      this.addFavorite(userId, productId);
      return true;
    }
  }

  public getFavoriteProducts(userId: string): Product[] {
    const ids = this.getFavoriteIds(userId);
    if (ids.length === 0) return [];

    const all = storeService.getProducts();
    // Maintain newest-favorite first order
    const idOrder = [...ids].reverse();
    return idOrder
      .map((id) => all.find((p: Product) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }

  public subscribe(callback: () => void): () => void {
    window.addEventListener(FAVORITES_EVENT, callback);
    return () => {
      window.removeEventListener(FAVORITES_EVENT, callback);
    };
  }
}

export const favoriteService = new FavoriteService();
