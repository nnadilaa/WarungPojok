import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Phone, MapPin, Clock, Send, ChevronRight, CheckCircle2 } from 'lucide-react';
import { storeService } from '../../services/storeService';

export const ContactPage: React.FC = () => {
  const settings = storeService.getSettings();

  const [name, setName] = useState('');
  const [wa, setWa] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && message.trim()) {
      setSubmitted(true);
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-4xl mx-auto">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Kontak Warung
        </span>
      </nav>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
          Hubungi {settings.storeName}
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
          Punya pertanyaan seputar stok sembako, pesanan grosir, atau layanan antar? Kami siap membantu.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* Contact Info Cards (Left) */}
        <div className="md:col-span-5 space-y-4">
          <div className="bg-white dark:bg-[#15201d] rounded-3xl p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4 text-xs">
            
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <span className="text-stone-400 block font-medium">WhatsApp / Telepon:</span>
                <span className="font-bold text-stone-900 dark:text-stone-100 text-sm">
                  {settings.whatsappNumber}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <span className="text-stone-400 block font-medium">Alamat Warung:</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  {settings.address}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <span className="text-stone-400 block font-medium">Jam Operasional:</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100">
                  {settings.openingHours}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat Langsung WhatsApp</span>
              </a>
            </div>

          </div>
        </div>

        {/* Message Form (Right) */}
        <div className="md:col-span-7 bg-white dark:bg-[#15201d] rounded-3xl p-6 sm:p-7 border border-stone-200/90 dark:border-stone-800 shadow-xs">
          
          <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100 pb-2 border-b border-stone-100 dark:border-stone-800 mb-4">
            Kirim Pesan / Masukan Pelanggan
          </h3>

          {submitted ? (
            <div className="p-6 text-center space-y-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h4 className="font-bold text-sm text-emerald-900 dark:text-emerald-100">
                Pesan Anda Berhasil Terkirim!
              </h4>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                Terima kasih atas pesan dan masukan Anda. Tim warung akan merespons melalui WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-semibold text-emerald-700 hover:underline pt-2 block mx-auto"
              >
                Kirim Pesan Lain
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                  Nama Anda *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama pemesan / warga"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600 text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                  Nomor WhatsApp / HP *
                </label>
                <input
                  type="tel"
                  required
                  value={wa}
                  onChange={(e) => setWa(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600 text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 dark:text-stone-300 block mb-1">
                  Isi Pesan / Pertanyaan *
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tuliskan pertanyaan stok, request produk sembako, atau pesan lainnya..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:outline-none focus:border-emerald-600 text-stone-900 dark:text-stone-100"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim Pesan</span>
              </button>
            </form>
          )}

        </div>

      </div>

    </div>
  );
};
