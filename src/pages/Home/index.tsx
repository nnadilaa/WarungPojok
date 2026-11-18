import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowDown, 
  Tag, 
  Scale, 
  Truck, 
  ShieldCheck, 
  CreditCard, 
  Clock, 
  ArrowRight,
  Flame,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { PriceInfoCard } from '../../components/product/PriceInfoCard';
import { CategoryCard } from '../../components/product/CategoryCard';
import { ProductCard } from '../../components/product/ProductCard';

import { firebaseProductService, firebaseCategoryService } from '../../services/firebase';
import { Category, Product } from '../../types';

export const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>(() => storeService.getCategories());
  const [allProducts, setAllProducts] = useState<Product[]>(() => storeService.getProducts());
  const priceHistories = storeService.getPriceHistories();

  useEffect(() => {
    let isMounted = true;
    const unsubCats = firebaseCategoryService.subscribeCategories(
      (cats) => {
        if (isMounted && cats.length > 0) setCategories(cats);
      },
      (err) => console.warn('[HomePage] Categories sync error:', err)
    );

    const unsubProds = firebaseProductService.subscribeProducts(
      (prods) => {
        if (isMounted && prods.length > 0) setAllProducts(prods);
      },
      (err) => console.warn('[HomePage] Products sync error:', err)
    );

    return () => {
      isMounted = false;
      unsubCats();
      unsubProds();
    };
  }, []);

  const promoProducts = allProducts.filter((p) => p.isPromo).slice(0, 4);
  const featuredProducts = allProducts.filter((p) => p.isFeatured).slice(0, 4);

  const [waInput, setWaInput] = useState('');
  const [waSubscribed, setWaSubscribed] = useState(false);

  const handleWaSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (waInput.trim()) {
      setWaSubscribed(true);
      setWaInput('');
    }
  };

  return (
    <div className="space-y-12 sm:space-y-16 pb-12">
      
      {/* 1. HERO SECTION (Enclosed Rounded Card with Soft Mint Organic Gradient as in Screenshot) */}
      <section className="pt-2 sm:pt-4">
        <div className="relative overflow-hidden rounded-3xl sm:rounded-[36px] bg-gradient-to-br from-[#eaf6ef] via-[#f2faf5] to-[#ebf7f0] dark:from-[#0d1f1a] dark:via-[#132a23] dark:to-[#0f1d19] border border-emerald-200/60 dark:border-emerald-800/50 p-6 sm:p-8 lg:p-10 shadow-xs">
          
          {/* Subtle decorative background ambient glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-200/30 dark:bg-emerald-600/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
          <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-emerald-100/40 dark:bg-emerald-800/10 rounded-full blur-2xl pointer-events-none -mb-16" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            
            {/* Left Column: Headline & Value Statement */}
            <div className="lg:col-span-7 space-y-5">
              
              {/* Kicker Tag */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300 text-xs font-bold tracking-tight">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <span>TOKO SEMBAKO TETANGGA FAVORIT</span>
              </div>

              {/* Main Headline with decorative wave */}
              <div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight leading-[1.15]">
                  Sembako Lengkap, <br />
                  <span className="text-emerald-800 dark:text-emerald-400">Harga Bersahabat</span>
                </h1>
                {/* Soft decorative wavy underline from screenshot */}
                <svg className="w-44 sm:w-52 h-2.5 sm:h-3 text-emerald-600/50 dark:text-emerald-400/50 mt-1" viewBox="0 0 200 12" fill="none">
                  <path d="M2 8C20 3 30 11 50 6C70 1 80 11 100 6C120 1 130 11 150 6C170 1 180 11 198 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>

              {/* Subtitle */}
              <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base leading-relaxed max-w-xl">
                Belanja kebutuhan dapur dan rumah tangga tanpa repot keluar rumah. Kualitas terjamin, timbangan pas, diantar sampai depan pintu oleh kurir tetangga sendiri.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/produk"
                  className="px-6 py-3 rounded-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-sm flex items-center gap-2 shadow-sm wp-btn"
                >
                  <span>Belanja Sekarang</span>
                  <ArrowDown className="w-4 h-4" />
                </Link>
                <Link
                  to="/promo"
                  className="px-5 py-3 rounded-full bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 font-semibold text-sm flex items-center gap-2 shadow-xs wp-btn"
                >
                  <Tag className="w-4 h-4 text-amber-500" />
                  <span>Lihat Promo Hari Ini</span>
                </Link>
              </div>

              {/* Quick Guarantees */}
              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-stone-600 dark:text-stone-400">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-emerald-600" />
                  <span>Timbangan Dijamin Pas</span>
                </div>
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>Bisa Bayar di Tempat (COD)</span>
                </div>
              </div>

            </div>

            {/* Right Column: Info Harga Hari Ini Card */}
            <div className="lg:col-span-5 w-full">
              <PriceInfoCard priceHistories={priceHistories} />
            </div>

          </div>
        </div>
      </section>

      {/* 2. KATEGORI PILIHAN SECTION */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
              Kategori Pilihan
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
              Pilih kelompok belanjaan dapur untuk kemudahan pencarian.
            </p>
          </div>
          <Link
            to="/produk"
            className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 shrink-0"
          >
            <span>Lihat Semua Kategori</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      </section>

      {/* 3. PROMO MURAH MANTAP SECTION */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" />
              <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
                Lagi Promo Murah Mantap
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
              Diskon spesial kebutuhan pokok pekan ini sampai persediaan habis.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Berakhir dalam: 14 Jam 22 Menit</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {promoProducts.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* 4. PRODUK TERLARIS DI LINGKUNGAN KITA */}
      <section className="space-y-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            ★ ANDALAN TETANGGA
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight mt-0.5">
            Produk Terlaris di Lingkungan Kita
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            Langganan warga setiap minggu, perputaran cepat & selalu stok baru.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {featuredProducts.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* 5. 4 VALUE PROPOSITIONS (HARGA JUJUR, ANTAR CEPAT, STOK SELALU UPDATE, BAYAR MUDAH) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-[#15201d] rounded-2xl p-5 border border-stone-200/80 dark:border-stone-800 shadow-xs flex flex-col gap-3 wp-theme-surface wp-card-interactive">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100">
              Harga Jujur
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
              Timbangan digital presisi terkalibrasi, harga bersaing sama pasar tradisional tanpa markup tersembunyi.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#15201d] rounded-2xl p-5 border border-stone-200/80 dark:border-stone-800 shadow-xs flex flex-col gap-3 wp-theme-surface wp-card-interactive">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100">
              Antar Cepat
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
              Pengantaran langsung oleh kurir warung sendiri. Estimasi 30–60 menit langsung mendarat di teras rumah.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#15201d] rounded-2xl p-5 border border-stone-200/80 dark:border-stone-800 shadow-xs flex flex-col gap-3 wp-theme-surface wp-card-interactive">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100">
              Stok Selalu Update
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
              Pasokan segar datang setiap subuh. Jaminan anti barang kedaluwarsa atau kemasan cacat.
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#15201d] rounded-2xl p-5 border border-stone-200/80 dark:border-stone-800 shadow-xs flex flex-col gap-3 wp-theme-surface wp-card-interactive">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100">
              Bayar Mudah (Simulasi)
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
              Bisa bayar tunai di tempat (COD), QRIS dari semua dompet digital & m-banking, atau transfer kilat demo.
            </p>
          </div>
        </div>

      </section>

      {/* 6. WHATSAPP NOTIFICATION DEMO BANNER */}
      <section className="bg-emerald-50/70 dark:bg-emerald-950/30 rounded-3xl p-6 sm:p-8 border border-emerald-200/70 dark:border-emerald-800/60 wp-theme-surface">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center lg:text-left">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
              📢 NOTIFIKASI PASAR LANGSUNG
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
              Mau Info Harga Turun & Promo Langsung di WhatsApp?
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-xl">
              Daftarkan nomor WhatsApp Anda untuk dapat notifikasi diskon mingguan dan rekap update harga sembako setiap pagi tanpa spam.
            </p>
          </div>

          <form onSubmit={handleWaSubscribe} className="w-full lg:w-auto flex flex-col sm:flex-row items-center gap-2 shrink-0">
            {waSubscribed ? (
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-semibold bg-emerald-100/70 dark:bg-emerald-900/40 px-5 py-3 rounded-xl border border-emerald-300">
                <CheckCircle2 className="w-5 h-5" />
                <span>Terima kasih! Nomor demo Anda tersimpan.</span>
              </div>
            ) : (
              <>
                <input
                  type="tel"
                  value={waInput}
                  onChange={(e) => setWaInput(e.target.value)}
                  placeholder="+62 812-3456-7890"
                  className="w-full sm:w-64 px-4 py-2.5 rounded-xl bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 text-xs sm:text-sm border border-stone-300 dark:border-stone-700 focus:outline-none focus:border-emerald-600"
                  required
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm shrink-0 shadow-xs wp-btn"
                >
                  Langganan Notifikasi
                </button>
              </>
            )}
          </form>
        </div>
      </section>

    </div>
  );
};
