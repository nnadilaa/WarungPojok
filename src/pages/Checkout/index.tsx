import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Truck, 
  Store, 
  CreditCard, 
  QrCode, 
  Banknote, 
  ShieldAlert, 
  Check, 
  ChevronRight, 
  AlertCircle,
  Clock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Package
} from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { storeService } from '../../services/storeService';
import { formatRupiah } from '../../utils';
import { FulfillmentType, PaymentMethod, OrderItem } from '../../types';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, subtotal, discountTotal = 0, deliveryFee, packagingFee, grandTotal, couponCode, clearCart } = useCart() as any;
  const { currentUser, isAuthenticated } = useAuth();
  const settings = storeService.getSettings();

  // Form State
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState(
    'Jl. Melati Raya No. 4, RT 02/RW 04, Kelurahan Cibubur (Dekat Masjid Al-Huda)'
  );
  const [customerNote, setCustomerNote] = useState('Mohon diantar sebelum jam makan siang.');
  const [selectedMethodId, setSelectedMethodId] = useState<string>('qris');
  const [agreedDemo, setAgreedDemo] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If cart is empty
  if (items.length === 0) {
    return (
      <div className="py-20 text-center max-w-md mx-auto space-y-4 px-4">
        <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
          Keranjang Belanja Kosong
        </h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          Silakan tambahkan bahan masakan dan sembako ke keranjang sebelum melanjutkan proses checkout.
        </p>
        <Link
          to="/produk"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-800 text-white rounded-full text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-sm"
        >
          <span>Pilih Sembako Sekarang</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const effectiveDeliveryFee = fulfillmentType === 'pickup' ? 0 : deliveryFee;
  const finalGrandTotal = Math.max(0, subtotal - (discountTotal || 0) + effectiveDeliveryFee + packagingFee);

  const paymentOptions: { id: string; method: PaymentMethod; name: string; desc: string; icon: any; badge?: string }[] = [
    {
      id: 'qris',
      method: 'qris_simulated',
      name: 'QRIS (Simulasi Instan)',
      desc: 'Scan kode QRIS melalui GoPay, OVO, Dana, BCA Mobile, atau semua m-banking.',
      icon: QrCode,
      badge: 'Paling Praktis',
    },
    {
      id: 'cod',
      method: 'cod_simulated',
      name: 'Bayar di Tempat (COD)',
      desc: 'Bayar tunai pas ke kurir warung saat pesanan mendarat di teras rumah.',
      icon: Banknote,
      badge: 'Bisa Tunai',
    },
    {
      id: 'bank_bca',
      method: 'bank_transfer_simulated',
      name: 'Transfer BCA (Simulasi)',
      desc: 'Virtual account BCA demo otomatis terverifikasi sistem.',
      icon: CreditCard,
    },
    {
      id: 'bank_mandiri',
      method: 'bank_transfer_simulated',
      name: 'Transfer Mandiri (Simulasi)',
      desc: 'Virtual account Livin by Mandiri demo tanpa potongan admin.',
      icon: CreditCard,
    },
    {
      id: 'bank_bri',
      method: 'bank_transfer_simulated',
      name: 'Transfer BRI / BRIVA (Simulasi)',
      desc: 'Virtual account BRImo demo terhubung otomatis.',
      icon: CreditCard,
    },
    {
      id: 'bank_bni',
      method: 'bank_transfer_simulated',
      name: 'Transfer BNI (Simulasi)',
      desc: 'Virtual account BNI Mobile Banking simulasi.',
      icon: CreditCard,
    },
  ];

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim()) {
      setErrorMessage('Nama pemesan wajib diisi.');
      return;
    }

    if (!phone.trim()) {
      setErrorMessage('Nomor WhatsApp / HP wajib diisi untuk konfirmasi.');
      return;
    }

    if (!agreedDemo) {
      setErrorMessage('Anda wajib menyetujui pernyataan simulasi demo PKL.');
      return;
    }

    if (fulfillmentType === 'delivery' && !deliveryAddress.trim()) {
      setErrorMessage('Alamat pengantaran wajib diisi untuk layanan delivery.');
      return;
    }

    setIsSubmitting(true);

    const chosenOption = paymentOptions.find((p) => p.id === selectedMethodId) || paymentOptions[0];

    // Build order items snapshots
    const orderItems: OrderItem[] = items.map((item: any) => {
      const liveProduct = storeService.getProductById(item.productId);
      return {
        productId: item.productId,
        productNameSnapshot: item.productSnapshot.name,
        productSlugSnapshot: item.productSnapshot.slug,
        imageUrlSnapshot: item.productSnapshot.imageUrl,
        optionId: item.optionId,
        optionLabelSnapshot: item.optionSnapshot.label,
        baseQty: item.optionSnapshot.baseQty,
        quantity: item.quantity,
        unitPriceSnapshot: item.optionSnapshot.price,
        costPerBaseUnitSnapshot: liveProduct?.costPerBaseUnit || 5000,
        lineTotal: item.optionSnapshot.price * item.quantity,
        customNote: item.customNote,
      };
    });

    const result = storeService.createOrder({
      customerUid: (currentUser as any)?.uid || (currentUser as any)?.id || `guest-${Date.now()}`,
      customerSnapshot: {
        name: name.trim(),
        email: email.trim() || `${phone.replace(/[^0-9]/g, '')}@pembeli.warungpojok`,
        phone: phone.trim(),
      },
      fulfillmentType,
      deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress.trim() : undefined,
      customerNote: customerNote.trim() || undefined,
      items: orderItems,
      subtotal,
      discountTotal,
      couponCode: couponCode || undefined,
      deliveryFee: effectiveDeliveryFee,
      packagingFee,
      grandTotal: finalGrandTotal,
      paymentMethod: chosenOption.method,
    });

    setIsSubmitting(false);

    if (!result.success || !result.order) {
      setErrorMessage(result.message);
      return;
    }

    // Clear cart on successful order creation and stock reservation
    clearCart();

    // Navigate to simulated payment screen
    navigate(`/pembayaran/${result.order.id}`);
  };

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <Link to="/keranjang" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Keranjang Belanja
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Proses Checkout
        </span>
      </nav>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Checkout Belanjaan
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Lengkapi alamat dan pilih metode pembayaran simulasi untuk menyelesaikan pesanan.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2 shadow-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main 2-Column Grid */}
      <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Form: Steps 1, 2, 3 */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Step 1: Customer Info */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-stone-100 dark:border-stone-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-emerald-800 text-white font-bold text-xs flex items-center justify-center">
                1
              </span>
              <h2 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                Informasi Pemesan
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Nama Lengkap Pemesan *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ibu / Bapak ..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Nomor WhatsApp / HP *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-3456-7890"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Alamat Email (Opsional untuk bukti struk)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@contoh.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Fulfillment & Address */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-stone-100 dark:border-stone-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-emerald-800 text-white font-bold text-xs flex items-center justify-center">
                2
              </span>
              <h2 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                Metode Pengiriman / Pengambilan
              </h2>
            </div>

            {/* Delivery vs Pickup Radio Tabs */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`p-4 rounded-2xl border text-left transition-all relative ${
                  fulfillmentType === 'delivery'
                    ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 shadow-xs'
                    : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Truck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="font-bold text-xs sm:text-sm">Diantar Kurir Warung</span>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  Radius 5 km • Estimasi 30–45 menit sampai
                </p>
                {fulfillmentType === 'delivery' && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`p-4 rounded-2xl border text-left transition-all relative ${
                  fulfillmentType === 'pickup'
                    ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 shadow-xs'
                    : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Store className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="font-bold text-xs sm:text-sm">Ambil di Warung</span>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  Gratis Ongkir • Siap diambil dalam 15 menit
                </p>
                {fulfillmentType === 'pickup' && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </button>
            </div>

            {/* Address Field if Delivery */}
            {fulfillmentType === 'delivery' ? (
              <div className="space-y-4 pt-1 text-xs">
                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Alamat Pengantaran Lengkap *
                  </label>
                  <textarea
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, dan patokan (cth: pagar hitam depan pos ronda)..."
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Catatan untuk Kurir (Opsional)
                  </label>
                  <input
                    type="text"
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="Contoh: Tolong gantung di pagar atau titip ke satpam..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                  />
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700 text-xs space-y-1">
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  📍 Lokasi Pengambilan:
                </p>
                <p className="text-stone-600 dark:text-stone-400">
                  {settings.address}
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium pt-1">
                  Pesanan Anda akan disiapkan dan dapat diambil setelah status pembayaran berhasil.
                </p>
              </div>
            )}
          </div>

          {/* Step 3: Payment Method (Simulated) */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-stone-100 dark:border-stone-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-emerald-800 text-white font-bold text-xs flex items-center justify-center">
                3
              </span>
              <h2 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                Pilih Metode Pembayaran Simulasi
              </h2>
            </div>

            {/* Simulation Warning Banner */}
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">SIMULASI — TIDAK ADA PEMBAYARAN SUNGGUHAN</p>
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  Aplikasi ini merupakan proyek PKL. Anda tidak akan dikenakan biaya atau diminta memasukkan rekening asli.
                </p>
              </div>
            </div>

            {/* Payment Options Grid */}
            <div className="space-y-2.5">
              {paymentOptions.map((opt) => {
                const Icon = opt.icon;
                const isSelected = selectedMethodId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedMethodId(opt.id)}
                    className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-xs'
                        : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800/60'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected 
                          ? 'bg-emerald-700 text-white' 
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                            {opt.name}
                          </span>
                          {opt.badge && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                          {opt.desc}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 mt-1">
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        isSelected 
                          ? 'border-emerald-700 bg-emerald-700 text-white' 
                          : 'border-stone-300 dark:border-stone-600'
                      }`}>
                        {isSelected && <Check className="w-3 h-3" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Checkbox agreement */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedDemo}
                  onChange={(e) => setAgreedDemo(e.target.checked)}
                  className="mt-0.5 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  Saya memahami bahwa transaksi ini adalah <strong>simulasi akademis PKL</strong> dan stok akan ditahan selama 15 menit untuk demonstrasi pemesanan.
                </span>
              </label>
            </div>

          </div>

        </div>

        {/* Right Sticky Order Summary */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          
          <div className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/80 dark:border-stone-800 shadow-sm space-y-5">
            
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
              <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                Ringkasan Pesanan
              </h3>
              <span className="text-xs text-stone-500 font-medium">
                {items.length} Macam Barang
              </span>
            </div>

            {/* Item List Preview */}
            <div className="max-h-60 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800 pr-1">
              {items.map((item: any) => (
                <div key={item.id} className="py-2.5 flex items-center gap-3 text-xs">
                  <img
                    src={item.productSnapshot.imageUrl}
                    alt={item.productSnapshot.name}
                    className="w-10 h-10 object-cover rounded-lg bg-stone-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {item.productSnapshot.name}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {item.optionSnapshot.label} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-stone-900 dark:text-stone-100 shrink-0 tabular-nums">
                    {formatRupiah(item.optionSnapshot.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-2 pt-3 border-t border-stone-100 dark:border-stone-800 text-xs">
              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Total Harga Barang:</span>
                <span className="tabular-nums font-medium">{formatRupiah(subtotal)}</span>
              </div>

              {discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Diskon Promo & Paket:</span>
                  <span className="tabular-nums">−{formatRupiah(discountTotal)}</span>
                </div>
              )}

              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Biaya Pengantaran:</span>
                <span className="tabular-nums font-medium">
                  {effectiveDeliveryFee === 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">Gratis</span>
                  ) : (
                    formatRupiah(effectiveDeliveryFee)
                  )}
                </span>
              </div>

              <div className="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Biaya Kemasan Ramah Lingkungan:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Gratis</span>
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-stone-700 flex justify-between items-baseline">
                <div>
                  <span className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                    Total Pembayaran:
                  </span>
                  <p className="text-[10px] text-stone-400">Termasuk pajak & simulasi nota</p>
                </div>
                <span className="font-black text-xl text-emerald-800 dark:text-emerald-400 tabular-nums">
                  {formatRupiah(finalGrandTotal)}
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Memproses Pesanan...' : 'Buat Pesanan & Bayar Simulasi'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Reassurance Features */}
            <div className="grid grid-cols-3 gap-2 pt-2 text-[10px] text-center text-stone-500 border-t border-stone-100 dark:border-stone-800">
              <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/60">
                <Clock className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
                <span>Tahan Stok 15 Mnt</span>
              </div>
              <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/60">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
                <span>Timbangan Pas</span>
              </div>
              <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/60">
                <Package className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
                <span>Kurir Tetangga</span>
              </div>
            </div>

          </div>

        </div>

      </form>

    </div>
  );
};
