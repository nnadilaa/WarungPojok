import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, Star } from 'lucide-react';
import { Product } from '../../types';
import { formatRupiah } from '../../utils';
import { useCart } from '../../contexts/CartContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  // Pick first active sale option as default
  const defaultOption = product.saleOptions.find((opt) => opt.isActive) || product.saleOptions[0];
  const hasPackageSavings = product.saleOptions.some((opt) => opt.badge || opt.baseQty > 1);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!defaultOption) return;

    addToCart(product, defaultOption, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const isOutOfStock = product.onHandQtyBase - product.reservedQtyBase <= 0;

  return (
    <div className="group bg-white dark:bg-[#15201d] rounded-2xl border border-stone-200/90 dark:border-stone-800/90 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
      
      <div>
        {/* Image Container with Badges */}
        <Link to={`/produk/${product.slug}`} className="relative block aspect-4/3 overflow-hidden bg-stone-100 dark:bg-stone-800">
          <img
            src={product.imageUrls[0]}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />

          {/* Badges */}
          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 z-10">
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

          {/* Out of Stock Overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center">
              <span className="text-xs font-bold text-white bg-red-600 px-3 py-1 rounded-full uppercase tracking-wider">
                Stok Habis
              </span>
            </div>
          )}
        </Link>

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

          {/* Package savings callout pill (as in reference category page) */}
          {hasPackageSavings && defaultOption && (
            <div className="mt-2 text-[10px] font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 px-2 py-0.5 rounded-md truncate">
              Tersedia paket hemat & grosir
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
          onClick={handleQuickAdd}
          className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            isOutOfStock
              ? 'bg-stone-200 dark:bg-stone-800 text-stone-400 cursor-not-allowed'
              : added
              ? 'bg-emerald-800 text-white'
              : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs'
          }`}
        >
          {added ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Ditambahkan!</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>+ Keranjang</span>
            </>
          )}
        </button>
      </div>

    </div>
  );
};
