import React from 'react';
import { Link } from 'react-router-dom';
import { Store, MapPin, Clock, MessageCircle, ShieldCheck, Heart } from 'lucide-react';
import { storeService } from '../../services/storeService';

export const Footer: React.FC = () => {
  const settings = storeService.getSettings();

  return (
    <footer className="bg-[#f7f6f0] dark:bg-[#0e1614] border-t border-stone-200 dark:border-stone-800 transition-colors pt-12 pb-8 mt-16 text-xs text-stone-600 dark:text-stone-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          
          {/* Column 1: Store Brand & Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-700 flex items-center justify-center text-white">
                <Store className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg text-emerald-900 dark:text-emerald-300 tracking-tight">
                WarungPojok
              </span>
            </div>
            
            <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
              Sahabat Dapur Keluarga & Tetangga Tercinta. Menyediakan kebutuhan pokok sembako segar, bersih, timbangan akurat, dan hemat untuk kehangatan meja makan keluarga.
            </p>

            <div className="space-y-2 pt-1 text-[11px]">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{settings.openingHours}</span>
              </div>
            </div>
          </div>

          {/* Column 2: Tautan Cepat */}
          <div>
            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 mb-4 tracking-tight">
              Layanan & Bantuan
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link to="/tentang-kami" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                  Tentang Kami
                </Link>
              </li>
              <li>
                <Link to="/produk" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                  Katalog Sembako Lengkap
                </Link>
              </li>
              <li>
                <Link to="/promo" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                  Promo Murah Mantap
                </Link>
              </li>
              <li>
                <Link to="/akun/pesanan" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                  Cek Status Pesanan
                </Link>
              </li>
              <li>
                <span className="text-stone-500 dark:text-stone-400">Area Pengantaran (Radius 5 km)</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Care & WhatsApp */}
          <div>
            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 mb-4 tracking-tight">
              Bantuan Pelanggan
            </h4>
            <p className="mb-3 text-stone-600 dark:text-stone-400 leading-relaxed">
              Ada pertanyaan atau ingin titip belanjaan khusus? Hubungi tim warung kami langsung via WhatsApp:
            </p>
            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold transition-colors shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Bantuan WhatsApp</span>
            </a>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-2">
              Respon cepat setiap hari selama jam operasional warung.
            </p>
          </div>

          {/* Column 4: Supported Simulated Payments & Showcase Note */}
          <div>
            <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 mb-4 tracking-tight">
              Metode Pembayaran (Simulasi)
            </h4>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 mb-3">
              Mendukung simulasi metode pembayaran untuk showcase PKL:
            </p>
            <div className="grid grid-cols-2 gap-2 text-center text-[11px] font-medium text-stone-700 dark:text-stone-300">
              <span className="p-2 rounded-lg bg-stone-200/80 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700">
                QRIS (Simulasi)
              </span>
              <span className="p-2 rounded-lg bg-stone-200/80 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700">
                COD (Bayar Ditempat)
              </span>
              <span className="p-2 rounded-lg bg-stone-200/80 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700">
                Transfer BCA / Mandiri
              </span>
              <span className="p-2 rounded-lg bg-stone-200/80 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700">
                Transfer BRI / BNI
              </span>
            </div>
            <div className="mt-4 flex items-center gap-2 text-[11px] text-emerald-800 dark:text-emerald-400 font-semibold bg-emerald-100/60 dark:bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800/60">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Showcase PKL: Tidak ada transaksi uang sungguhan</span>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-stone-200/80 dark:border-stone-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-stone-500 dark:text-stone-400">
          <div>
            © 2026 WarungPojok. Sembako Segar & Terpercaya untuk Tetangga Tercinta.
          </div>
          <div className="flex items-center gap-1.5">
            <span>Dibuat dengan</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>untuk Laporan PKL Sistem Informasi Sembako</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
