import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Check, Star, Heart, Layers } from 'lucide-react';
import { Product } from '../../types';
import { formatRupiah } from '../../utils';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { favoriteService } from '../../services/favoriteService';
import { ProductOptionSelector } from './ProductOptionSelector';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { currentUser, isAuthenticated } = useAuth();
  
  const [added, setAdded] = useState(false);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isFav, setIsFav] = useState(false);

  // Pick first active sale option as default
  const defaultOption = product.saleOptions.find((opt) => opt.isActive) || product.saleOptions[0];
  const hasMultipleOptions = product.saleOptions.length > 1;
  const hasPackageSavings = product.saleOptions.some((opt) => opt.badge || opt.baseQty > 1);

  // Sync favorite state
  useEffect(() => {
    if (isAuthenticated && currentUser) {
      setIsFav(favoriteService.isFavorite(currentUser.uid, product.id));
    } else {
      setIsFav(false);
    }

    const unsubscribe = favoriteService.subscribe(() => {
      if (isAuthenticated && currentUser) {
        setIsFav(favoriteService.isFavorite(currentUser.uid, product.id));
      }
    });

    return unsubscribe;
  }, [currentUser, isAuthenticated, product.id]);

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated || !currentUser) {
      navigate('/masuk');
      return;
    }

    const nextState = favoriteService.toggleFavorite(currentUser.uid, product.id);
    setIsFav(nextState);
  };

  const handleActionClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isOutOfStock) return;

    if (hasMultipleOptions) {
      // If product has packages / multiple options, open selection modal
      setIsSelectorOpen(true);
    } else {
      // Single option: directly add to cart
      if (!defaultOption) return;
      addToCart(product, defaultOption, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1200);
    }
  };

  const isOutOfStock = product.onHandQtyBase - product.reservedQtyBase <= 0;

  return (
    <>
      <div className="group bg-white dark:bg-[#15201d] rounded-2xl border border-stone-200/90 dark:border-stone-800/90 overflow-hidden shadow-xs hover:shadow-lg hover:border-emerald-300/80 dark:hover:border-emerald-700/70 wp-card-interactive wp-theme-surface flex flex-col justify-between">
        
        <div>
          {/* Image Container with Badges & Favorite Heart Button */}
          <div className="relative block aspect-4/3 overflow-hidden bg-stone-100 dark:bg-stone-800">
            <Link to={`/produk/${product.slug}`} className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500">
              <img
                src={product.imageUrls[0]}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-200 ease-out"
              />
            </Link>

            {/* Badges */}
            <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 z-10 pointer-events-none">
              {product.promoBadge && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500 text-stone-900 shadow-xs">
                  {product.promoBadge}
                </span>
              )}
              {product.isFeatured && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-600 text-white shadow-xs">
                  Pilihan Warga
                </span>
              )}
            </div>

            {/* Favorite Heart Button: Strictly on click prevents navigation or add to cart */}
            <button
              type="button"
              onClick={handleToggleFavorite}
              title={isFav ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
              aria-label="Simpan ke Favorit"
              className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-white/90 dark:bg-stone-900/90 backdrop-blur-xs flex items-center justify-center shadow-xs wp-btn hover:scale-105"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isFav 
                    ? 'fill-red-500 text-red-500' 
                    : 'text-stone-400 dark:text-stone-300 hover:text-red-500'
                }`}
              />
            </button>

            {/* Out of Stock Overlay */}
            {isOutOfStock && (
              <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center pointer-events-none z-10">
                <span className="text-xs font-bold text-white bg-red-600 px-3 py-1 rounded-full uppercase tracking-wider">
                  Stok Habis
                </span>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-3.5 sm:p-4">
            
            {/* Rating & Sold count */}
            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400 mb-1.5">
              {product.rating && (
                <div className="flex items-center text-amber-500 font-semibold gap-0.5">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{product.rating.toFixed(1)}</span>
                </div>
              )}
              {product.soldCount && (
                <>
                  <span>•</span>
                  <span>Terjual {product.soldCount}+</span>
                </>
              )}
              {product.brand && (
                <>
                  <span>•</span>
                  <span className="truncate max-w-[100px]">{product.brand}</span>
                </>
              )}
            </div>

            {/* Product Title */}
            <Link to={`/produk/${product.slug}`} className="block">
              <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100 line-clamp-2 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors leading-snug">
                {product.name}
              </h3>
            </Link>

            {/* Short Option / Package Highlight */}
            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 truncate">
              {defaultOption?.label}
            </p>

            {/* Package savings callout pill */}
            {hasPackageSavings && defaultOption && (
              <div className="mt-2 text-[10px] font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 px-2 py-0.5 rounded-md truncate flex items-center gap-1">
                <Layers className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>Tersedia {product.saleOptions.length} pilihan paket hemat</span>
              </div>
            )}

          </div>
        </div>

        {/* Price & Action Button */}
        <div className="p-3.5 sm:p-4 pt-0">
          <div className="flex items-end justify-between gap-2 mb-3">
            <div>
              <div className="font-extrabold text-base text-stone-900 dark:text-stone-100 num-tabular">
                {defaultOption ? formatRupiah(defaultOption.price) : 'Rp0'}
              </div>
              {defaultOption?.originalPrice && (
                <div className="text-[11px] text-stone-400 line-through num-tabular">
                  {formatRupiah(defaultOption.originalPrice)}
                </div>
              )}
            </div>
            <span className="text-[11px] text-stone-500 dark:text-stone-400">
              / {product.baseUnit.label.toLowerCase()}
            </span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleActionClick}
            className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 wp-btn ${
              isOutOfStock
                ? 'bg-stone-200 dark:bg-stone-800 text-stone-400 cursor-not-allowed'
                : added
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs'
            }`}
          >
            {added ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Ditambahkan!</span>
              </>
            ) : hasMultipleOptions ? (
              <>
                <Layers className="w-3.5 h-3.5" />
                <span>Pilih Paket</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Keranjang</span>
              </>
            )}
          </button>
        </div>

      </div>

      {/* Product Option Selector Modal for Multi-package products */}
      {hasMultipleOptions && (
        <ProductOptionSelector
          product={product}
          isOpen={isSelectorOpen}
          onClose={() => setIsSelectorOpen(false)}
          onAdded={() => {
            setAdded(true);
            setTimeout(() => setAdded(false), 1500);
          }}
        />
      )}
    </>
  );
};
