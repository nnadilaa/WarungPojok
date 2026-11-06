import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ChevronRight, ShoppingBag, ArrowRight, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { favoriteService } from '../../services/favoriteService';
import { Product } from '../../types';
import { ProductCard } from '../../components/product/ProductCard';

export const FavoritesPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = () => {
    if (currentUser) {
      const items = favoriteService.getFavoriteProducts(currentUser.uid);
      setFavoriteProducts(items);
    } else {
      setFavoriteProducts([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadFavorites();

    const unsubscribe = favoriteService.subscribe(() => {
      loadFavorites();
    });

    return unsubscribe;
  }, [currentUser]);

  const handleClearAll = () => {
    if (!currentUser) return;
    if (window.confirm('Yakin ingin mengosongkan semua daftar produk favorit Anda?')) {
      favoriteProducts.forEach((p) => {
        favoriteService.removeFavorite(currentUser.uid, p.id);
      });
      loadFavorites();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/akun/profil" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Akun Saya
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Favorit Saya
        </span>
      </nav>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-stone-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
              <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
                Favorit Saya
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Koleksi sembako langganan Anda untuk kemudahan pesan ulang kapan saja
              </p>
            </div>
          </div>
        </div>

        {favoriteProducts.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {favoriteProducts.length} Produk Disimpan
            </span>
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs font-semibold text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:border-rose-300 transition-colors flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Kosongkan</span>
            </button>
          </div>
        )}
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="py-16 text-center text-xs text-stone-400">
          Memuat produk favorit Anda...
        </div>
      ) : favoriteProducts.length > 0 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {favoriteProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/80 dark:border-stone-800 text-center flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-600 dark:text-stone-400">
            <span>Ingin mencari bumbu atau sembako lainnya?</span>
            <Link
              to="/produk"
              className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              <span>Buka Katalog Sembako Lengkap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="py-16 sm:py-24 max-w-md mx-auto text-center space-y-5">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/60 flex items-center justify-center text-rose-500 shadow-sm">
            <Heart className="w-10 h-10 stroke-[1.5]" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-black text-stone-900 dark:text-stone-100 tracking-tight">
              Belum Ada Produk Favorit
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 leading-relaxed">
              Tandai bumbu dapur, beras, atau minyak goreng langganan Anda dengan menekan ikon hati pada kartu produk agar mudah dipesan ulang sewaktu-waktu.
            </p>
          </div>

          <div className="pt-2">
            <Link
              to="/produk"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm transition-all shadow-sm active:scale-95"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Mulai Belanja Sekarang</span>
            </Link>
          </div>
        </div>
      )}

    </div>
  );
};
