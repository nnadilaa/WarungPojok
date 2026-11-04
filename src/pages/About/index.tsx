import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Store, 
  ShieldCheck, 
  Heart, 
  MapPin, 
  Clock, 
  Truck, 
  ChevronRight, 
  ChevronDown,
  MessageCircle,
  ExternalLink,
  Sparkles,
  Scale,
  Leaf,
  Users,
  CheckCircle2,
  Calendar,
  Phone
} from 'lucide-react';
import { storeService } from '../../services/storeService';

export const AboutPage: React.FC = () => {
  const settings = storeService.getSettings();

  // Accordion state for FAQ
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqItems = [
    {
      q: 'Apakah bisa pesan antar ke luar area warung?',
      a: 'Bisa banget! Untuk radius 3 km (seputar kelurahan dan sekitarnya), kurir mandiri warung kami langsung antar dalam 15–30 menit. Di luar radius tersebut, pesanan dikirim menggunakan kurir instan rekanan dengan ongkir transparan.',
    },
    {
      q: 'Bagaimana jika telur yang sampai retak atau sayur kurang segar?',
      a: 'Garansi 100% uang kembali atau diganti saat itu juga! Kami selalu mengecek butir telur satu per satu sebelum dikemas. Jika terjadi kerusakan selama pengantaran, foto barang dan kirim via WhatsApp, kami kirim penggantinya segera tanpa biaya tambahan.',
    },
    {
      q: 'Apakah bisa bayar tunai (COD) saat kurir sampai?',
      a: 'Sangat bisa! Anda dapat memilih metode Bayar di Tempat (COD) saat checkout. Kurir kami membawa uang kembalian pas sehingga proses belanja tetap nyaman dan ramah.',
    },
    {
      q: 'Berapa minimal belanja untuk menikmati gratis ongkir?',
      a: 'Gratis ongkir berlaku untuk pembelanjaan minimal Rp50.000 khusus area radius 3 km seputar WarungPojok. Untuk belanja di bawah Rp50.000, ongkir kurir tetangga hanya Rp5.000 flat.',
    },
    {
      q: 'Apakah pembayaran di website ini aman?',
      a: 'Website ini merupakan prototipe sistem informasi simulasi dalam rangka Praktik Kerja Lapangan (PKL). Seluruh pembayaran bersifat SIMULASI dan tidak memotong saldo/rekening sungguhan.',
    },
  ];

  return (
    <div className="space-y-16 pb-16 max-w-6xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Tentang Kami
        </span>
      </nav>

      {/* 1. Hero Section (2-Column Split matching reference) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        
        {/* Left Column: Hero Text */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
            <Store className="w-3.5 h-3.5 text-emerald-600" />
            <span>Sembako Jujur & Hangat di Lingkungan Tetangga</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-stone-900 dark:text-stone-100 tracking-tight leading-[1.15]">
            Warung keluarga, <br />
            <span className="text-emerald-800 dark:text-emerald-400 underline decoration-emerald-300 dark:decoration-emerald-700 underline-offset-4">
              rasa tetangga.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed max-w-xl">
            Menjembatani kehangatan warung kelontong tradisional dengan kepraktisan belanja masa kini. Dari beras wangi pulen, telur segar subuh, hingga sayuran hijau higienis dengan timbangan pas tanpa basa-basi.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/produk"
              className="px-6 py-3 rounded-full bg-emerald-800 dark:bg-emerald-700 text-white font-semibold text-xs sm:text-sm hover:bg-emerald-900 dark:hover:bg-emerald-600 transition-colors shadow-sm flex items-center gap-2"
            >
              <span>Belanja Sekarang</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <a
              href="#cerita-warung"
              className="px-5 py-3 rounded-full border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 font-semibold text-xs sm:text-sm hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              Lihat Cerita Kami
            </a>
          </div>

          {/* Social Proof Avatars */}
          <div className="flex items-center gap-3 pt-4 border-t border-stone-200/80 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-400">
            <div className="flex -space-x-2">
              <span className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 border-2 border-white dark:border-stone-900 flex items-center justify-center font-bold text-[10px]">
                WA
              </span>
              <span className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 border-2 border-white dark:border-stone-900 flex items-center justify-center font-bold text-[10px]">
                TR
              </span>
              <span className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 border-2 border-white dark:border-stone-900 flex items-center justify-center font-bold text-[10px]">
                JK
              </span>
            </div>
            <span>
              Dipercaya lebih dari <strong className="font-semibold text-stone-900 dark:text-stone-100">1.000+ tetangga</strong> seputar warung & sekitarnya.
            </span>
          </div>
        </div>

        {/* Right Column: Hero Visual Card */}
        <div className="lg:col-span-5">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-tr from-emerald-900 via-emerald-800 to-emerald-950 text-white p-6 sm:p-8 shadow-xl border border-emerald-700/40">
            {/* Top Badges */}
            <div className="flex items-center justify-between gap-2 mb-6">
              <span className="px-3 py-1 rounded-full bg-amber-600 text-amber-100 text-xs font-bold tracking-wider uppercase">
                Sejak 2018
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-700/80 text-emerald-200 text-xs font-semibold flex items-center gap-1 border border-emerald-600">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                100% Halal & Higienis
              </span>
            </div>

            {/* Illustrative Store Scene */}
            <div className="my-6 text-center space-y-4">
              <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-emerald-200 shadow-inner">
                <Store className="w-12 h-12 sm:w-14 sm:h-14" />
              </div>
              <div>
                <h3 className="font-bold text-xl text-white">
                  WarungPojok Melati
                </h3>
                <p className="text-xs text-emerald-200/90 mt-1">
                  Gerai Sembako Modern & Ramah Tetangga
                </p>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-emerald-700/60 flex items-center justify-between text-xs text-emerald-200">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-300" />
                Warung Favorit Tetangga
              </span>
              <span className="font-semibold text-amber-300">
                Pilihan Ibu Rumah Tangga
              </span>
            </div>
          </div>
        </div>

      </section>

      {/* 2. Four Key Stats Cards */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-1">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2">
            <Store className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-900 dark:text-emerald-300 tabular-nums">500+</p>
          <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">Produk Sembako & Dapur</p>
          <p className="text-[11px] text-stone-500">Pilihan lengkap kebutuhan harian</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-1">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2">
            <Users className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-900 dark:text-emerald-300 tabular-nums">1.000+</p>
          <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">Tetangga & Pelanggan Setia</p>
          <p className="text-[11px] text-stone-500">Keluarga terlayani di lingkungan sekitar</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-1">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2">
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-900 dark:text-emerald-300 tabular-nums">7 Hari</p>
          <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">Buka Setiap Hari</p>
          <p className="text-[11px] text-stone-500">Pukul 06.00 – 21.00 WIB</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-1">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2">
            <Truck className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-900 dark:text-emerald-300 tabular-nums">15–30 Mnt</p>
          <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">Rata-rata Pengantaran</p>
          <p className="text-[11px] text-stone-500">Kilat kurir tetangga ke teras rumah</p>
        </div>
      </section>

      {/* 3. Story Section & 3 Value Pillars */}
      <section id="cerita-warung" className="space-y-8 scroll-mt-20">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Kenapa WarungPojok?
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Cerita dari Meja Teras Menuju Dapur Warga
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            Bermula dari etalase teras sederhana di tahun 2018 untuk melayani kebutuhan bumbu masak para tetangga satu gang, WarungPojok selalu memegang teguh prinsip: sembako berkualitas tak perlu mahal, dan kejujuran timbangan adalah berkah keluarga.
          </p>
        </div>

        {/* 3 Core Value Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
              Harga Jujur
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Timbangan digital terkalibrasi presisi sampai gram terkecil. Tidak ada markup tersembunyi atau biaya tak transparan.
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Pasti Sesuai Takaran
              </span>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
              Barang Segar
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Sayur bayam, kangkung, cabai rawit, dan telur ayam dipilih langsung setiap subuh dari pasar induk dan peternak rekanan terpercaya.
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Dipetik & Dipilih Subuh
              </span>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
              Pelayanan Ramah
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Senyum hangat khas warung tetangga. Bisa titip belanjaan khusus, request potongan daging, atau minta antar via WhatsApp.
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Admin Cepat Tanggap
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* 4. Journey Timeline (Perjalanan Membangun Warung Tetangga) */}
      <section className="space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-1">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Langkah Kecil Kami
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Perjalanan Membangun Warung Tetangga
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-2 relative">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              2018
            </span>
            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
              Meja Teras Rumah
            </h4>
            <p className="text-xs text-stone-500 leading-relaxed">
              Berawal dari 1 etalase kayu di teras rumah. Menyediakan garam, beras, dan telur untuk tetangga terdekat.
            </p>
            <div className="pt-2 text-[11px] text-stone-400">
              📍 Area Lingkungan RT 02
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-2 relative">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              2020
            </span>
            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
              Pesan Antar Pandemi
            </h4>
            <p className="text-xs text-stone-500 leading-relaxed">
              Membantu warga saat masa sulit dengan inisiatif antar tanpa ongkir lewat WhatsApp agar para ibu tetap bisa memasak aman di rumah.
            </p>
            <div className="pt-2 text-[11px] text-stone-400">
              💬 Solusi Antar Warga
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-2 relative">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              2022
            </span>
            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
              Kemitraan Petani Lokal
            </h4>
            <p className="text-xs text-stone-500 leading-relaxed">
              Bekerja sama langsung dengan kelompok tani beras & sayur. Mulai menerapkan kemasan besek bambu dan kantong ramah lingkungan.
            </p>
            <div className="pt-2 text-[11px] text-stone-400">
              🌱 Sayur Organik & Segar
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-2 relative">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-xs font-bold">
              2026
            </span>
            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
              Warung Modern Digital
            </h4>
            <p className="text-xs text-stone-500 leading-relaxed">
              Menghadirkan toko sembako online praktis untuk generasi muda urban, tanpa sedikit pun menghilangkan senyum hangat warung tetangga.
            </p>
            <div className="pt-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              📱 Aplikasi & Web Sembako
            </div>
          </div>
        </div>
      </section>

      {/* 5. Founder & Team Profile */}
      <section className="bg-stone-100/70 dark:bg-[#131c1a] rounded-3xl p-6 sm:p-10 border border-stone-200/80 dark:border-stone-800 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          
          <div className="md:col-span-4 text-center space-y-3">
            <div className="w-28 h-28 mx-auto rounded-full bg-emerald-800 text-emerald-100 border-4 border-white dark:border-stone-800 flex items-center justify-center font-bold text-3xl shadow-md">
              IR
            </div>
            <div>
              <h3 className="font-bold text-lg text-stone-900 dark:text-stone-100">
                Ibu Rahmawati
              </h3>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                Pendiri & Penjaga Kualitas WarungPojok
              </p>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold mt-1">
                ⭐ Disukai 99.4% Pelanggan
              </p>
            </div>
          </div>

          <div className="md:col-span-8 space-y-4">
            <blockquote className="text-sm sm:text-base italic text-stone-700 dark:text-stone-300 leading-relaxed border-l-2 border-emerald-600 pl-4">
              “Belanja sembako itu bukan cuma soal transaksi beli dan bayar, tapi silaturahmi antar warga. Kami pastikan setiap butir beras dan telur yang sampai di meja makanmu adalah yang terbaik, sama seperti yang kami sajikan untuk anak-anak di rumah.”
            </blockquote>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              — Ibu Rahmawati, Catatan Hangat Dapur WarungPojok
            </p>

            <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
              <p className="text-xs font-bold text-stone-700 dark:text-stone-300 mb-2">
                Keluarga & Tim Pendukung Kami:
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-3 py-1 rounded-full bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300">
                  🛵 <strong>Mas Hendra</strong> — Kurir Antar Kilat
                </span>
                <span className="px-3 py-1 rounded-full bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300">
                  🥬 <strong>Teh Siti</strong> — Kurator Pilih Sayur & Buah
                </span>
                <span className="px-3 py-1 rounded-full bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300">
                  ⚖️ <strong>Bang Ari</strong> — Timbangan & Kemasan Ramah Lingkungan
                </span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 6. Contact & Store Location (Pintu Warung Selalu Terbuka) */}
      <section className="space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-1">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Kunjungi Toko Fisik
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Pintu Warung Selalu Terbuka
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Details Card */}
          <div className="lg:col-span-6 p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100">Alamat Lengkap Toko</h4>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed mt-0.5">
                    {settings.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100">Jam Operasional</h4>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed mt-0.5">
                    {settings.openingHours} (Termasuk Hari Libur Nasional)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100">Radius Kirim Bebas Minimal</h4>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed mt-0.5">
                    {settings.deliveryAreaDescription} • Gratis ongkir min. belanja Rp50.000.
                  </p>
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs text-center transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Tanya / Titip Belanja via WhatsApp</span>
            </a>
          </div>

          {/* Interactive Map Visual Mockup */}
          <div className="lg:col-span-6 p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-500 border-b border-stone-100 dark:border-stone-800 pb-3">
              <span className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                Titik Lokasi: Gerai WarungPojok
              </span>
              <span>Buka Sekarang</span>
            </div>

            {/* Map Canvas Graphic */}
            <div className="h-48 sm:h-56 rounded-2xl bg-emerald-50 dark:bg-stone-800 relative overflow-hidden border border-emerald-100 dark:border-stone-700 flex flex-col items-center justify-center text-center p-4">
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#059669_1px,transparent_1px)] [background-size:16px_16px]" />
              
              <div className="relative z-10 space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-700 text-white flex items-center justify-center mx-auto shadow-lg animate-bounce">
                  <MapPin className="w-6 h-6" />
                </div>
                <p className="font-bold text-sm text-stone-900 dark:text-stone-100">
                  WarungPojok Sembako
                </p>
                <p className="text-[11px] text-stone-600 dark:text-stone-400 max-w-xs">
                  {settings.address}
                </p>
              </div>
            </div>

            <a
              href={settings.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 font-semibold text-xs text-center transition-colors flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-stone-500" />
              <span>Buka di Google Maps</span>
            </a>
          </div>

        </div>
      </section>

      {/* 7. FAQ Accordion (5 Pertanyaan Seputar Warung) */}
      <section className="space-y-6 max-w-3xl mx-auto">
        <div className="text-center space-y-1">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Pertanyaan Warga
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Sering Ditanyakan Seputar Warung
          </h2>
          <p className="text-xs text-stone-500">
            Jawaban cepat untuk belanja sembako yang tenang dan nyaman.
          </p>
        </div>

        <div className="space-y-3">
          {faqItems.map((item, index) => {
            const isOpen = openFaq === index;
            return (
              <div
                key={item.q}
                className="rounded-2xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 overflow-hidden shadow-xs transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 font-semibold text-xs sm:text-sm text-stone-900 dark:text-stone-100 hover:text-emerald-700 dark:hover:text-emerald-400"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform duration-200 shrink-0 ${
                      isOpen ? 'rotate-180 text-emerald-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-5 sm:px-5 text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed border-t border-stone-100 dark:border-stone-800/80 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Bottom CTA Banner */}
      <section className="rounded-3xl bg-emerald-900 text-white p-8 sm:p-12 relative overflow-hidden shadow-lg border border-emerald-800">
        <div className="relative z-10 max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-800 text-emerald-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Kulkas Kosong? Jangan Khawatir
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Kulkas kosong? WarungPojok siap antar sekarang juga!
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200 leading-relaxed">
            Pesan sekarang, dalam sekejap bumbu masak, beras pulen, minyak goreng, dan telur pilihan sudah mendarat di depan pagar rumahmu.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/produk"
              className="px-6 py-2.5 rounded-full bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-xs sm:text-sm transition-colors shadow-sm"
            >
              Belanja Sekarang
            </Link>
            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-full bg-emerald-800/80 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm transition-colors border border-emerald-700 flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Hubungi WhatsApp</span>
            </a>
          </div>
        </div>
      </section>

      {/* 9. Academic PKL Disclosure */}
      <section className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-stone-700 dark:text-stone-300 space-y-2">
        <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Informasi Proyek Akademik PKL:</span>
        </div>
        <p className="italic font-semibold text-emerald-950 dark:text-emerald-200">
          “Perancangan dan Implementasi Sistem Informasi Persediaan dan Penjualan Berbasis Web pada UMKM Toko Sembako”
        </p>
        <p className="text-[11px] text-stone-500 dark:text-stone-400">
          Aplikasi ini dikembangkan untuk tujuan showcase dan evaluasi akademik. Seluruh fitur pembayaran, pemotongan stok, dan penerbitan struk transaksi merupakan simulasi berbasis aturan bisnis nyata tanpa perputaran uang komersial.
        </p>
      </section>

    </div>
  );
};
