import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ChevronRight, 
  Star, 
  ShieldCheck, 
  Truck, 
  Scale, 
  CreditCard, 
  Minus, 
  Plus, 
  ShoppingBag, 
  Zap, 
  Check, 
  AlertCircle,
  Heart
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { formatRupiah } from '../../utils';
import { Product, SaleOption } from '../../types';
import { SaleOptionSelector } from '../../components/product/SaleOptionSelector';
import { ProductCard } from '../../components/product/ProductCard';
import { ProductDetailSkeleton } from '../../components/common/Skeleton';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { favoriteService } from '../../services/favoriteService';
import { firebaseProductService } from '../../services/firebase';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(() => storeService.getProductBySlug(slug || '') || null);
  const [allProducts, setAllProducts] = useState<Product[]>(() => storeService.getProducts());
  const [loading, setLoading] = useState<boolean>(!product);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        if (slug) {
          const fsProd = await firebaseProductService.getProductBySlug(slug);
          if (isMounted && fsProd) {
            setProduct(fsProd);
          }
          const fsAll = await firebaseProductService.getProducts();
          if (isMounted && fsAll.length > 0) {
            setAllProducts(fsAll);
          }
        }
      } catch (err) {
        console.warn('[ProductDetailPage] Firestore fetch error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  // Loading state
  if (loading) {
    return <ProductDetailSkeleton />;
  }

  // If not found
  if (!product) {
    return (
      <div className="py-16 text-center max-w-md mx-auto space-y-4">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
        <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
          Produk Tidak Ditemukan
        </h2>
        <p className="text-xs text-stone-500">
          Produk yang Anda cari mungkin sudah dipindahkan atau dihapus dari katalog warung.
        </p>
        <Link
          to="/produk"
          className="inline-block px-5 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 transition-colors"
        >
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  // Active Sale Option & Quantity
  const [selectedOption, setSelectedOption] = useState<SaleOption>(() => {
    return product.saleOptions.find((opt: SaleOption) => opt.isActive) || product.saleOptions[0];
  });
  const { currentUser, isAuthenticated } = useAuth();
  const [isFav, setIsFav] = useState(false);

  // Sync favorite state
  React.useEffect(() => {
    if (isAuthenticated && currentUser && product) {
      setIsFav(favoriteService.isFavorite(currentUser.uid, product.id));
    } else {
      setIsFav(false);
    }

    const unsubscribe = favoriteService.subscribe(() => {
      if (isAuthenticated && currentUser && product) {
        setIsFav(favoriteService.isFavorite(currentUser.uid, product.id));
      }
    });

    return unsubscribe;
  }, [currentUser, isAuthenticated, product]);

  const handleToggleFavorite = () => {
    if (!isAuthenticated || !currentUser) {
      navigate('/masuk');
      return;
    }
    if (product) {
      const next = favoriteService.toggleFavorite(currentUser.uid, product.id);
      setIsFav(next);
    }
  };

  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'info' | 'reviews' | 'storage'>('desc');
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [addedToast, setAddedToast] = useState<boolean>(false);

  // Available physical stock
  const availableStock = product.onHandQtyBase - product.reservedQtyBase;
  const isOutOfStock = availableStock <= 0;

  // Subtotal for selected variant * quantity
  const currentSubtotal = selectedOption ? selectedOption.price * quantity : 0;

  const handleAddToCart = () => {
    if (!selectedOption || isOutOfStock) return;
    addToCart(product, selectedOption, quantity);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2000);
  };

  const handleBuyNow = () => {
    if (!selectedOption || isOutOfStock) return;
    addToCart(product, selectedOption, quantity);
    navigate('/checkout');
  };

  // Related products in the same category
  const relatedProducts = allProducts
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="space-y-8 pb-16">
      
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/produk" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Katalog
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-stone-900 dark:text-stone-100 truncate max-w-xs">
          {product.name}
        </span>
      </nav>

      {/* Main Grid: Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Image Gallery & Trust Card */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-4 border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden wp-theme-surface">
            <div className="aspect-square rounded-2xl overflow-hidden bg-stone-100 dark:bg-stone-800 relative group">
              <img
                src={product.imageUrls[activeImageIndex] || product.imageUrls[0]}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              />

              <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500 text-stone-900 shadow-xs">
                  ORIGINAL 100%
                </span>
                {product.isFeatured && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-700 text-white shadow-xs">
                    TERLARIS
                  </span>
                )}
              </div>

              {/* Heart Favorite Button */}
              <button
                type="button"
                onClick={handleToggleFavorite}
                title={isFav ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 dark:bg-stone-900/90 backdrop-blur-xs flex items-center justify-center shadow-xs wp-btn hover:scale-110"
              >
                <Heart
                  className={`w-5 h-5 transition-colors ${
                    isFav 
                      ? 'fill-red-500 text-red-500' 
                      : 'text-stone-400 dark:text-stone-300 hover:text-red-500'
                  }`}
                />
              </button>
            </div>

            {/* Thumbnail Carousel */}
            {product.imageUrls.length > 1 && (
              <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
                {product.imageUrls.map((url: string, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 wp-btn ${
                      activeImageIndex === idx
                        ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Trust Banner Card (as in screenshot) */}
          <div className="bg-emerald-50/70 dark:bg-emerald-950/40 rounded-2xl p-4 border border-emerald-200/80 dark:border-emerald-800/80 flex items-start gap-3 wp-theme-surface">
            <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
              <strong className="text-emerald-900 dark:text-emerald-200 font-semibold block mb-0.5">
                Jaminan Belanja Tetangga Warung Pojok:
              </strong>
              Jika kemasan rusak, bocor, atau kedaluwarsa, kami tukar langsung tanpa ribet saat kurir sampai di depan pintu Anda.
            </div>
          </div>
        </div>

        {/* Right Column: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-5 bg-white dark:bg-[#15201d] rounded-3xl p-6 sm:p-7 border border-stone-200/90 dark:border-stone-800 shadow-xs wp-theme-surface">
          
          {/* Header Metadata */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full">
                {product.brand || 'Produk Sembako Pilihan'}
              </span>

              <div className="flex items-center gap-1.5 text-xs">
                <span className={`w-2 h-2 rounded-full ${isOutOfStock ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'}`} />
                <span className="font-semibold text-stone-700 dark:text-stone-300">
                  {isOutOfStock ? 'Stok Habis' : `Stok Tersedia (Sisa ${availableStock} ${product.baseUnit.label.toLowerCase()})`}
                </span>
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight leading-snug">
              {product.name}
            </h1>

            {/* Rating and discussions */}
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 mt-2">
              <div className="flex items-center text-amber-500 font-semibold gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{product.rating ? product.rating.toFixed(1) : '4.9'}</span>
              </div>
              <span>•</span>
              <span>{product.reviewCount || 1200} ulasan</span>
              <span>•</span>
              <span>Terjual {product.soldCount || 3500}+</span>
            </div>
          </div>

          {/* Base Unit Price Lead */}
          <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/80 dark:border-stone-700/80 flex items-center justify-between">
            <span className="text-xs text-stone-500 dark:text-stone-400">Harga Satuan Eceran:</span>
            <div className="text-right">
              <span className="text-lg font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
                {formatRupiah(selectedOption?.price || 0)}
              </span>
              <span className="text-xs text-stone-500 dark:text-stone-400 ml-1">
                / {selectedOption?.label || product.baseUnit.label}
              </span>
            </div>
          </div>

          {/* Interactive Sale Option Selector (1 sachet, paket 3, renceng 10 / timbangan) */}
          <SaleOptionSelector
            saleOptions={product.saleOptions}
            selectedOption={selectedOption}
            onSelectOption={setSelectedOption}
            baseUnitLabel={product.baseUnit.label}
          />

          {/* Quantity Stepper */}
          <div className="flex items-center justify-between pt-2">
            <div>
              <label className="text-xs font-bold text-stone-900 dark:text-stone-100 block">
                Atur Jumlah Pembelian:
              </label>
              <span className="text-[11px] text-stone-500">
                Total unit: {quantity * selectedOption.baseQty} {product.baseUnit.label.toLowerCase()}
              </span>
            </div>

            <div className="flex items-center border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden bg-stone-50 dark:bg-stone-800">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-9 h-9 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-30 wp-btn"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center font-bold text-xs text-stone-900 dark:text-stone-100 num-tabular">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Tambah jumlah"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-9 h-9 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 wp-btn"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Subtotal Pembelian Card (as in screenshot) */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/80 space-y-2 wp-theme-surface">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-stone-600 dark:text-stone-400 block font-medium">
                  Subtotal Pembelian:
                </span>
                <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold">
                  {quantity}x {selectedOption.label}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xl font-extrabold text-stone-900 dark:text-stone-100 num-tabular">
                  {formatRupiah(currentSubtotal)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-emerald-200/50 dark:border-emerald-800/50 flex items-center gap-2 text-[11px] text-stone-600 dark:text-stone-400">
              <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Estimasi sampai <strong>30–45 menit</strong> langsung diantar oleh Mas Kurir Warung ke rumah Anda.</span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className="py-3 px-4 rounded-xl border border-emerald-700 text-emerald-800 dark:text-emerald-300 dark:border-emerald-500 font-bold text-xs hover:bg-emerald-50 dark:hover:bg-emerald-950/50 flex items-center justify-center gap-2 disabled:opacity-40 wp-btn"
            >
              {addedToast ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Sudah Masuk Keranjang!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>+ Tambah ke Keranjang</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleBuyNow}
              className="py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs disabled:opacity-40 wp-btn"
            >
              <Zap className="w-4 h-4" />
              <span>Beli Langsung (COD / QRIS)</span>
            </button>
          </div>

          {/* Service Feature Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-stone-100 dark:border-stone-800 text-center text-[10px] text-stone-600 dark:text-stone-400">
            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/40">
              <Truck className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
              <span>Antar Cepat 30 Mnt</span>
            </div>
            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/40">
              <Scale className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
              <span>Harga Jujur & Pas</span>
            </div>
            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/40">
              <CreditCard className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
              <span>Bayar di Tempat</span>
            </div>
            <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/40">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
              <span>Jaminan Segar 100%</span>
            </div>
          </div>

        </div>

      </div>

      {/* Product Information Tabs */}
      <div className="bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-6 wp-theme-surface">
        
        {/* Tab Headers */}
        <div className="flex items-center gap-4 border-b border-stone-200 dark:border-stone-800 overflow-x-auto">
          {[
            { id: 'desc', label: 'Deskripsi Lengkap' },
            { id: 'info', label: 'Info Produk & Komposisi' },
            { id: 'reviews', label: `Ulasan Pembeli (${product.reviewCount || 1240})` },
            { id: 'storage', label: 'Cara Penyimpanan' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-3 text-xs sm:text-sm font-semibold whitespace-nowrap wp-btn relative ${
                activeTab === tab.id
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 wp-fade-in" />
              )}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div key={activeTab} className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed wp-panel-enter">
          {activeTab === 'desc' && (
            <div className="space-y-4">
              <p>{product.description}</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-700/70">
                  <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100 mb-1">
                    ☕ Rasa Mantap & Bersih
                  </h4>
                  <p className="text-xs text-stone-500">
                    Kualitas terjaga dengan pengemasan higienis standar pabrik terdaftar BPOM.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-700/70">
                  <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100 mb-1">
                    🌿 Nyaman di Lambung
                  </h4>
                  <p className="text-xs text-stone-500">
                    Formulasi rendah asam aman dinikmati santai sebelum beraktivitas.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-700/70">
                  <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100 mb-1">
                    ✨ Mudah Larut Sempurna
                  </h4>
                  <p className="text-xs text-stone-500">
                    Cukup diseduh dengan 180ml air panas mendidih untuk aroma harum maksimal.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'info' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-lg bg-stone-50 dark:bg-stone-800/40">
                  <span className="text-stone-400 block">Kategori Produk:</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100">{product.categoryId}</span>
                </div>
                <div className="p-3 rounded-lg bg-stone-50 dark:bg-stone-800/40">
                  <span className="text-stone-400 block">Merek / Produsen:</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100">{product.brand || 'UMKM Lokal'}</span>
                </div>
                <div className="p-3 rounded-lg bg-stone-50 dark:bg-stone-800/40">
                  <span className="text-stone-400 block">Satuan Stok Fisik:</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100">{product.baseUnit.label}</span>
                </div>
                <div className="p-3 rounded-lg bg-stone-50 dark:bg-stone-800/40">
                  <span className="text-stone-400 block">Komposisi Bahan:</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100">{product.composition || 'Bahan baku berkualitas, gula pasir murni, perisa alami.'}</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <div className="text-3xl font-extrabold text-emerald-800 dark:text-emerald-300">
                  {product.rating ? product.rating.toFixed(1) : '4.9'}
                </div>
                <div>
                  <div className="flex items-center text-amber-500 gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs text-stone-500">Berdasarkan kepuasan warga pelanggan setia</span>
                </div>
              </div>
              <div className="space-y-2 pt-2">
                <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/30 border border-stone-100 dark:border-stone-800">
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span>Ibu Wati (Blok B)</span>
                    <span className="text-stone-400 text-[11px]">2 hari lalu</span>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    "Pengantaran cepet banget Mas Kurirnya ramah. Kopi dan berasnya rapi dibungkus terpisah!"
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'storage' && (
            <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/40 space-y-2">
              <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100">
                Petunjuk Penyimpanan:
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                {product.storageInstruction || 'Simpan pada suhu ruang di tempat yang kering dan bersih. Hindari kontak langsung dengan lantai semen dan paparan sinar matahari terik.'}
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Related Products Recommendation */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100 tracking-tight">
              Produk Serupa & Rekomendasi
            </h3>
            <Link to="/produk" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
              Lihat Semua →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
};
