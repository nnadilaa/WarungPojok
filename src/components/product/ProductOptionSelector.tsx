import React, { useState, useEffect } from 'react';
import { X, Check, ShoppingBag, Plus, Minus, AlertCircle, Sparkles } from 'lucide-react';
import { Product, SaleOption } from '../../types';
import { formatRupiah } from '../../utils';
import { useCart } from '../../contexts/CartContext';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';

interface ProductOptionSelectorProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  onAdded?: () => void;
}

export const ProductOptionSelector: React.FC<ProductOptionSelectorProps> = ({
  product,
  isOpen,
  onClose,
  onAdded,
}) => {
  const { addToCart } = useCart();
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);

  // Find first active option or fallback to first option
  const activeOptions = product.saleOptions.filter((opt) => opt.isActive);
  const [selectedOption, setSelectedOption] = useState<SaleOption>(
    activeOptions[0] || product.saleOptions[0]
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const availableBase = product.onHandQtyBase - product.reservedQtyBase;
  const isOutOfStock = availableBase <= 0;

  // Max selectable quantity based on base units
  const maxPossibleQty = selectedOption?.baseQty > 0 
    ? Math.floor(availableBase / selectedOption.baseQty) 
    : 0;
  const isStockLimited = quantity >= maxPossibleQty;

  const handleSelectOption = (opt: SaleOption) => {
    setSelectedOption(opt);
    const newMax = opt.baseQty > 0 ? Math.floor(availableBase / opt.baseQty) : 0;
    if (quantity > newMax) {
      setQuantity(Math.max(1, newMax));
    }
  };

  const handleIncrement = () => {
    if (quantity < maxPossibleQty) {
      setQuantity((q) => q + 1);
    }
  };

  const handleDecrement = () => {
    setQuantity((q) => Math.max(1, q - 1));
  };

  const handleConfirmAddToCart = () => {
    if (!selectedOption || isOutOfStock || quantity <= 0) return;

    addToCart(product, selectedOption, quantity);
    setAdded(true);

    if (onAdded) {
      onAdded();
    }

    setTimeout(() => {
      setAdded(false);
      onClose();
    }, 700);
  };

  const currentSubtotal = selectedOption ? selectedOption.price * quantity : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-stone-950/60 backdrop-blur-xs ${
        isClosing ? 'wp-backdrop-exit' : 'wp-backdrop-enter'
      }`}
    >
      
      {/* Click outside backdrop */}
      <div 
        className="fixed inset-0 -z-10" 
        onClick={!isClosing ? onClose : undefined} 
      />

      {/* Modal Dialog Box */}
      <div 
        className={`w-full max-w-lg bg-white dark:bg-[#15201d] rounded-t-3xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] wp-theme-surface ${
          isClosing ? 'wp-sheet-exit' : 'wp-sheet-enter'
        }`}
      >
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
                Pilih Varian & Paket Sembako
              </h3>
              <p className="text-[11px] text-stone-400">
                Pilih satuan eceran, timbang, atau paket hemat
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pilihan varian"
            className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 flex items-center justify-center wp-btn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          
          {/* Product Summary Header */}
          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/50 border border-stone-100 dark:border-stone-800">
            <img
              src={product.imageUrls[0]}
              alt={product.name}
              className="w-16 h-16 rounded-xl object-cover bg-white shrink-0 border border-stone-200/80 dark:border-stone-700"
            />
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 line-clamp-1">
                {product.name}
              </h4>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Satuan Dasar: <span className="font-semibold text-stone-700 dark:text-stone-300">{product.baseUnit.label}</span>
                {product.brand && ` • ${product.brand}`}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                  isOutOfStock 
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                }`}>
                  {isOutOfStock ? 'Stok Habis' : `Stok: ${availableBase} ${product.baseUnit.label}`}
                </span>
                {product.promoBadge && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-400 text-stone-900">
                    {product.promoBadge}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Package Selection Options */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-900 dark:text-stone-100 block">
              Pilihan Paket Penjualan:
            </label>

            <div className="space-y-2">
              {product.saleOptions.map((opt) => {
                const isSelected = selectedOption?.id === opt.id;
                const savings = opt.originalPrice ? opt.originalPrice - opt.price : 0;
                const optMax = opt.baseQty > 0 ? Math.floor(availableBase / opt.baseQty) : 0;
                const optAvailable = optMax > 0;

                return (
                  <div
                    key={opt.id}
                    onClick={() => optAvailable && handleSelectOption(opt)}
                    className={`relative p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      !optAvailable
                        ? 'opacity-50 cursor-not-allowed bg-stone-50 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800'
                        : isSelected
                        ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/40 ring-1 ring-emerald-500/50 shadow-xs'
                        : 'border-stone-200 dark:border-stone-700/80 bg-white dark:bg-[#182622] hover:border-emerald-300 dark:hover:border-emerald-700'
                    }`}
                  >
                    {/* Radio & Title */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected 
                          ? 'border-emerald-600 bg-emerald-600' 
                          : 'border-stone-300 dark:border-stone-600 bg-transparent'
                      }`}>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs sm:text-sm font-bold ${
                            isSelected ? 'text-emerald-950 dark:text-emerald-200' : 'text-stone-800 dark:text-stone-200'
                          }`}>
                            {opt.label}
                          </span>
                          {opt.badge && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-400 text-stone-900 shadow-2xs">
                              {opt.badge}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                          {opt.baseQty > 1 ? (
                            <span>Isi: <strong>{opt.baseQty} {product.baseUnit.label}</strong></span>
                          ) : (
                            <span>Satuan eceran standard</span>
                          )}
                          {savings > 0 && (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center gap-0.5">
                              <Sparkles className="w-3 h-3 text-amber-500" />
                              Hemat {formatRupiah(savings)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Price column */}
                    <div className="text-right shrink-0">
                      <div className="text-sm sm:text-base font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
                        {formatRupiah(opt.price)}
                      </div>
                      {opt.originalPrice && opt.originalPrice > opt.price && (
                        <div className="text-[11px] text-stone-400 line-through num-tabular">
                          {formatRupiah(opt.originalPrice)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quantity Stepper */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/80 dark:border-stone-700/80">
            <div>
              <label className="text-xs font-bold text-stone-900 dark:text-stone-100 block">
                Jumlah Paket:
              </label>
              <span className="text-[11px] text-stone-500 dark:text-stone-400">
                Total isi: <strong>{quantity * (selectedOption?.baseQty || 1)} {product.baseUnit.label.toLowerCase()}</strong>
              </span>
            </div>

            <div className="flex items-center border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden bg-white dark:bg-stone-800 shadow-2xs">
              <button
                type="button"
                onClick={handleDecrement}
                disabled={quantity <= 1 || isOutOfStock}
                className="w-9 h-9 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700 disabled:opacity-30 transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-12 text-center font-extrabold text-xs sm:text-sm text-stone-900 dark:text-stone-100 num-tabular">
                {quantity}
              </span>
              <button
                type="button"
                onClick={handleIncrement}
                disabled={isStockLimited || isOutOfStock}
                className="w-9 h-9 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700 disabled:opacity-30 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Warning if stock limited */}
          {isStockLimited && maxPossibleQty > 0 && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Jumlah maksimum tercapai ({maxPossibleQty} paket tersedia dari sisa stok).</span>
            </div>
          )}

        </div>

        {/* Footer with Subtotal & Add Button */}
        <div className="p-4 sm:p-5 border-t border-stone-100 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/60 flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] text-stone-500 dark:text-stone-400 block font-medium">
              Subtotal Belanja:
            </span>
            <span className="text-lg sm:text-xl font-black text-emerald-800 dark:text-emerald-400 num-tabular">
              {formatRupiah(currentSubtotal)}
            </span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock || quantity <= 0}
            onClick={handleConfirmAddToCart}
            className={`py-3 px-5 sm:px-6 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 wp-btn shadow-sm ${
              added
                ? 'bg-emerald-900 text-white'
                : isOutOfStock
                ? 'bg-stone-200 dark:bg-stone-800 text-stone-400 cursor-not-allowed'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            }`}
          >
            {added ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Masuk Keranjang!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>Tambah ke Keranjang</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
