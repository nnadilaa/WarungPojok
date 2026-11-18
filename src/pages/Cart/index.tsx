import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ChevronRight, 
  Trash2, 
  Minus, 
  Plus, 
  Tag, 
  Truck, 
  ShieldCheck, 
  Scale, 
  ShoppingBag, 
  Check, 
  X, 
  MessageSquare,
  Sparkles,
  ArrowRight,
  CreditCard
} from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { storeService } from '../../services/storeService';
import { formatRupiah } from '../../utils';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { 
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
    grandTotal 
  } = useCart();

  const [addedCrossSellId, setAddedCrossSellId] = useState<string | null>(null);
  const [inputCoupon, setInputCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [activeEditingNoteIndex, setActiveEditingNoteIndex] = useState<number | null>(null);
  const [tempNoteText, setTempNoteText] = useState('');

  // Cross-sell suggestions for empty/populated cart
  const allProducts = storeService.getProducts();
  const quickCrossSells = allProducts.filter((p) => 
    p.id === 'prod-gula-gulaku-1kg' || 
    p.id === 'prod-indomie-goreng' || 
    p.id === 'prod-minyak-filma-2l'
  );

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');
    if (!inputCoupon.trim()) return;

    const res = applyCoupon(inputCoupon);
    if (res.success) {
      setCouponSuccess(res.message);
      setInputCoupon('');
    } else {
      setCouponError(res.message);
    }
  };

  const handleSaveNote = (productId: string, optionId: string) => {
    updateNote(productId, optionId, tempNoteText.trim());
    setActiveEditingNoteIndex(null);
    setTempNoteText('');
  };

  // Progress to Free Shipping
  const remainingForFreeShipping = Math.max(0, freeDeliveryThreshold - subtotal);
  const progressPercent = Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100));

  if (items.length === 0) {
    return (
      <div className="py-16 text-center max-w-md mx-auto space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
          Keranjang Belanja Masih Kosong
        </h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          Pilih sembako harian dan kebutuhan dapur keluarga Anda langsung dari etalase toko.
        </p>
        <Link
          to="/produk"
          className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-700 text-white rounded-xl text-xs font-bold hover:bg-emerald-800 shadow-xs wp-btn"
        >
          <span>Mulai Belanja Sembako</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Keranjang Belanja
        </span>
      </nav>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
          Keranjang Belanja
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          Stok belanjaan dapur harian langsung dari tetangga terpercaya.
        </p>
      </div>

      {/* Free Ongkir Progress Banner (matching screenshot) */}
      <div className="bg-emerald-50/80 dark:bg-emerald-950/40 rounded-2xl p-4 sm:p-5 border border-emerald-200/80 dark:border-emerald-800/80 space-y-3 wp-theme-surface">
        <div className="flex items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                {remainingForFreeShipping > 0 ? (
                  <>
                    Tambah belanja <strong className="text-emerald-800 dark:text-emerald-300">{formatRupiah(remainingForFreeShipping)}</strong> lagi untuk nikmati Gratis Ongkir Tetangga!
                  </>
                ) : (
                  <span className="text-emerald-800 dark:text-emerald-300 font-bold">
                    Selamat! Anda telah memenuhi syarat Gratis Ongkir Tetangga!
                  </span>
                )}
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Bebas ongkir kurir kilat khusus wilayah kelurahan sekitar warung.
              </p>
            </div>
          </div>

          <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-amber-500 text-stone-900 uppercase tracking-wider shrink-0">
            HEMAT RP5.000
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="w-full h-2 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-stone-500 dark:text-stone-400 num-tabular">
            <span>Terkumpul: {formatRupiah(subtotal)}</span>
            <span>Target: {formatRupiah(freeDeliveryThreshold)}</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Item List (Left) + Order Summary (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Cart Items List */}
        <div className="lg:col-span-8 space-y-4">
          
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4 wp-theme-surface">
            
            {/* Table Header Action */}
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded bg-emerald-700 text-white flex items-center justify-center text-[10px]">
                  ✓
                </span>
                <span className="font-bold text-stone-900 dark:text-stone-100">
                  Daftar Belanjaan ({items.length} Produk)
                </span>
              </div>
              <button
                type="button"
                onClick={clearCart}
                className="text-stone-400 hover:text-red-600 text-xs font-medium flex items-center gap-1 wp-btn"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Kosongkan</span>
              </button>
            </div>

            {/* Items */}
            <div className="divide-y divide-stone-100 dark:divide-stone-800/80">
              {items.map((item, idx) => {
                const itemSavings = (item.optionSnapshot.originalPrice || item.optionSnapshot.price) - item.optionSnapshot.price;
                const isEditingThisNote = activeEditingNoteIndex === idx;

                return (
                  <div key={`${item.productId}-${item.optionId}`} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start gap-3 sm:gap-4">
                      
                      {/* Checkbox Icon */}
                      <div className="mt-1">
                        <div className="w-4 h-4 rounded bg-emerald-700 text-white flex items-center justify-center text-[10px] shrink-0">
                          ✓
                        </div>
                      </div>

                      {/* Product Image */}
                      <img
                        src={item.productSnapshot.imageUrl}
                        alt={item.productSnapshot.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-stone-100 dark:bg-stone-800 shrink-0 border border-stone-200/60 dark:border-stone-700/60"
                      />

                      {/* Details & Controls */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1">
                          <div>
                            <Link
                              to={`/produk/${item.productSnapshot.slug}`}
                              className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 hover:text-emerald-700 dark:hover:text-emerald-400 line-clamp-1"
                            >
                              {item.productSnapshot.name}
                            </Link>
                            <p className="text-[11px] text-stone-500 dark:text-stone-400">
                              {item.optionSnapshot.label}
                            </p>
                          </div>

                          {/* Price */}
                          <div className="text-left sm:text-right">
                            <span className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100 num-tabular">
                              {formatRupiah(item.optionSnapshot.price * item.quantity)}
                            </span>
                            {itemSavings > 0 && (
                              <div className="flex items-center sm:justify-end gap-1.5 text-[10px]">
                                <span className="text-stone-400 line-through num-tabular">
                                  {formatRupiah((item.optionSnapshot.originalPrice || 0) * item.quantity)}
                                </span>
                                <span className="font-bold text-amber-600 dark:text-amber-400">
                                  Hemat {formatRupiah(itemSavings * item.quantity)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Note & Stepper Row */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          
                          {/* Note Field (shows chip as in screenshot) */}
                          <div className="flex-1 min-w-[200px]">
                            {isEditingThisNote ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={tempNoteText}
                                  onChange={(e) => setTempNoteText(e.target.value)}
                                  placeholder="misal: bungkus rapi / telur jangan retak"
                                  className="w-full text-xs px-2.5 py-1 rounded-lg border border-emerald-500 bg-white dark:bg-stone-900 focus:outline-none"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveNote(item.productId, item.optionId)}
                                  className="p-1 rounded bg-emerald-700 text-white hover:bg-emerald-800"
                                  title="Simpan Catatan"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveEditingNoteIndex(null)}
                                  className="p-1 rounded text-stone-400 hover:text-stone-600"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : item.customNote ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 text-[11px] text-emerald-800 dark:text-emerald-300">
                                <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span className="italic">"{item.customNote}"</span>
                                <button
                                  type="button"
                                  onClick={() => updateNote(item.productId, item.optionId, '')}
                                  className="text-stone-400 hover:text-stone-600 ml-1"
                                  title="Hapus Catatan"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveEditingNoteIndex(idx);
                                  setTempNoteText(item.customNote || '');
                                }}
                                className="text-[11px] text-stone-400 hover:text-emerald-700 flex items-center gap-1 transition-colors"
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>+ Tambah catatan (misal: bungkus rapi)</span>
                              </button>
                            )}
                          </div>

                          {/* Stepper & Trash */}
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              aria-label={`Hapus ${item.productSnapshot.name}`}
                              onClick={() => removeItem(item.productId, item.optionId)}
                              className="text-stone-400 hover:text-red-600 p-1 wp-btn"
                              title="Hapus item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="flex items-center border border-stone-200 dark:border-stone-700 rounded-lg overflow-hidden bg-stone-50 dark:bg-stone-800">
                              <button
                                type="button"
                                aria-label="Kurangi kuantitas"
                                onClick={() => updateQuantity(item.productId, item.optionId, item.quantity - 1)}
                                className="w-7 h-7 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 wp-btn"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-7 text-center font-bold text-xs text-stone-900 dark:text-stone-100 num-tabular">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Tambah kuantitas"
                                onClick={() => updateQuantity(item.productId, item.optionId, item.quantity + 1)}
                                className="w-7 h-7 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 wp-btn"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                        </div>

                      </div>

                    </div>
                  </div>
                );
              })}
            </div>

          </div>

          {/* Cross-Sell Section: "Jangan Lupa Bumbu Dapur & Camilan" (as in screenshot) */}
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-3 wp-theme-surface">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Jangan Lupa Bumbu Dapur & Camilan</span>
              </h3>
              <Link to="/produk" className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
                Lihat Semua →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {quickCrossSells.map((prod) => (
                <div key={prod.id} className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-700/70 flex flex-col justify-between">
                  <div className="flex items-center gap-2.5 mb-2">
                    <img
                      src={prod.imageUrls[0]}
                      alt={prod.name}
                      className="w-10 h-10 rounded-xl object-cover bg-white"
                    />
                    <div className="min-w-0">
                      <h4 className="font-semibold text-xs text-stone-900 dark:text-stone-100 truncate">
                        {prod.name}
                      </h4>
                      <p className="text-[11px] font-bold text-stone-900 dark:text-stone-200 num-tabular">
                        {formatRupiah(prod.saleOptions[0]?.price || 0)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const opt = prod.saleOptions[0];
                      if (opt) {
                        addToCart(prod, opt, 1);
                        setAddedCrossSellId(prod.id);
                        setTimeout(() => setAddedCrossSellId(null), 1200);
                      }
                    }}
                    className={`w-full py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 wp-btn ${
                      addedCrossSellId === prod.id
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    {addedCrossSellId === prod.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Ditambahkan!</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Trust propositions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 text-xs flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <strong className="block text-stone-900 dark:text-stone-100">Kualitas Segar</strong>
                <span className="text-[11px] text-stone-500">Dipilih langsung tiap pagi</span>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 text-xs flex items-center gap-2.5">
              <Scale className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <strong className="block text-stone-900 dark:text-stone-100">Timbangan Pasti Pas</strong>
                <span className="text-[11px] text-stone-500">Timbangan digital akurat</span>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 text-xs flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <strong className="block text-stone-900 dark:text-stone-100">Amanah Tetangga</strong>
                <span className="text-[11px] text-stone-500">Ramah, santun & terpercaya</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Order Summary Card (as in screenshot) */}
        <div className="lg:col-span-4 space-y-4 sticky top-24">
          
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-5 wp-theme-surface">
            
            {/* Courier Banner Pill */}
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 p-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/80">
              <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Pesanan diantar langsung oleh Kurir Resmi Warung</span>
            </div>

            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
                Ringkasan Pesanan
              </h3>
              <span className="text-xs text-stone-500 dark:text-stone-400 font-medium">
                {itemCount} Barang
              </span>
            </div>

            {/* Coupon Code Input */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 block">
                Punya Kupon Diskon Warung?
              </label>

              {couponCode ? (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Check className="w-3.5 h-3.5" />
                    <span>{couponCode} diterapkan (-{formatRupiah(couponDiscount)})</span>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="p-1 text-stone-400 hover:text-red-500"
                    title="Hapus Kupon"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={inputCoupon}
                    onChange={(e) => setInputCoupon(e.target.value)}
                    placeholder="misal: HEMATWARUNG"
                    className="flex-1 px-3 py-2 rounded-xl text-xs uppercase border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-stone-900 dark:bg-stone-700 hover:bg-stone-800 text-white rounded-xl text-xs font-bold wp-btn"
                  >
                    Gunakan
                  </button>
                </form>
              )}

              {couponError && <p className="text-[11px] text-red-600">{couponError}</p>}
              {couponSuccess && <p className="text-[11px] text-emerald-600">{couponSuccess}</p>}
            </div>

            {/* Price Calculations */}
            <div className="space-y-2.5 text-xs text-stone-600 dark:text-stone-400 pt-2 border-t border-stone-100 dark:border-stone-800">
              <div className="flex justify-between">
                <span>Total Harga ({itemCount} Barang)</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100 num-tabular">
                  {formatRupiah(subtotal)}
                </span>
              </div>

              {savingsTotal > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                  <span>Diskon Promo & Paket ⓘ</span>
                  <span className="num-tabular">-{formatRupiah(savingsTotal)}</span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <div>
                  <span className="block">Biaya Pengantaran</span>
                  <span className="text-[10px] text-stone-400">
                    {deliveryFee === 0 ? 'Gratis (min. belanja Rp127.500)' : 'Kurir Resmi Warung'}
                  </span>
                </div>
                <span className="font-semibold text-stone-900 dark:text-stone-100 num-tabular">
                  {deliveryFee === 0 ? (
                    <span className="text-emerald-600 font-bold">Gratis</span>
                  ) : (
                    formatRupiah(deliveryFee)
                  )}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span>Biaya Kemasan Ramah Lingkungan</span>
                <span className="text-emerald-600 font-bold">Gratis</span>
              </div>
            </div>

            {/* Grand Total */}
            <div className="pt-3 border-t border-stone-200 dark:border-stone-700 flex items-end justify-between">
              <div>
                <span className="text-xs text-stone-500 dark:text-stone-400 block font-medium">
                  Total Tagihan:
                </span>
                <span className="text-[10px] text-stone-400">
                  Termasuk PPN & Biaya Layanan
                </span>
              </div>
              <span className="text-2xl font-black text-emerald-800 dark:text-emerald-400 num-tabular">
                {formatRupiah(grandTotal)}
              </span>
            </div>

            {/* Checkout Button */}
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 px-4 bg-emerald-800 hover:bg-emerald-900 text-white rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm wp-btn"
            >
              <span>Lanjut ke Pembayaran</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Quick Guarantees (3 cards in screenshot) */}
            <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-stone-600 dark:text-stone-400 pt-1">
              <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/40">
                <CreditCard className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
                <span>Bisa COD di Tempat</span>
              </div>
              <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/40">
                <Truck className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
                <span>Antar 30–45 Menit</span>
              </div>
              <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/40">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
                <span>Garansi Uang Kembali</span>
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};
