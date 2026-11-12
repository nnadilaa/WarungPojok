import React, { useState, useRef } from 'react';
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
import { firebaseProductService, firebaseOrderService } from '../../services/firebase';
import { storeService } from '../../services/storeService';
import { addressService } from '../../services/addressService';
import { formatRupiah } from '../../utils';
import { FulfillmentType, PaymentMethod, OrderItem, SavedAddress } from '../../types';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const cart = useCart();
  const items = cart?.items || [];
  const subtotal = cart?.subtotal || 0;
  const discountTotal = cart?.couponDiscount || cart?.savingsTotal || 0;
  const deliveryFee = cart?.deliveryFee ?? 0;
  const packagingFee = cart?.packagingFee ?? 0;
  const couponCode = cart?.couponCode || '';
  const clearCart = cart?.clearCart || (() => {});
  const { currentUser } = useAuth();
  const settings = storeService.getSettings();

  const userId = currentUser?.uid || 'usr-customer-nadila';
  const savedAddresses = addressService.getAddresses(userId) || [];
  const defaultAddr = addressService.getDefaultAddress(userId);

  const formatAddressString = (addr?: SavedAddress): string => {
    if (!addr) return 'Jl. Kemuning Raya No. 14, RT 03/RW 05, Tebet Barat, Jakarta Selatan 12810';
    const parts = [
      addr.streetDetails,
      addr.subdistrict ? `Kel. ${addr.subdistrict}` : '',
      addr.district ? `Kec. ${addr.district}` : '',
      addr.city,
      addr.postalCode,
    ].filter(Boolean);
    return parts.join(', ');
  };

  const initialAddress = formatAddressString(defaultAddr);

  // Form State - ALL HOOKS MUST BE DECLARED UNCONDITIONALLY AT THE TOP!
  const [name, setName] = useState(defaultAddr?.recipientName || currentUser?.name || 'Nadila Safitri');
  const [email, setEmail] = useState(currentUser?.email || 'nadila.safitri@gmail.com');
  const [phone, setPhone] = useState(defaultAddr?.phone || currentUser?.phone || '0812-3456-7890');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr ? defaultAddr.id : 'custom');
  const [deliveryAddress, setDeliveryAddress] = useState(initialAddress);
  const [customerNote, setCustomerNote] = useState('Mohon diantar sebelum jam makan siang.');
  const [agreedDemo, setAgreedDemo] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [readinessSuccess, setReadinessSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const persistentOrderIdRef = useRef<string>(
    typeof window !== 'undefined' && window.sessionStorage && window.sessionStorage.getItem('wp_active_checkout_order_id')
      ? (window.sessionStorage.getItem('wp_active_checkout_order_id') as string)
      : (() => {
          const newId = `ord-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
          if (typeof window !== 'undefined' && window.sessionStorage) {
            try {
              window.sessionStorage.setItem('wp_active_checkout_order_id', newId);
            } catch {
              // ignore
            }
          }
          return newId;
        })()
  );
  const [paymentCategory, setPaymentCategory] = useState<'qris' | 'cod' | 'bank_transfer'>('qris');
  const [selectedBank, setSelectedBank] = useState<string>('bca');

  const BANK_LIST = [
    { id: 'bca', name: 'BCA (Bank Central Asia)', prefix: '88090' },
    { id: 'mandiri', name: 'Mandiri (Livin by Mandiri)', prefix: '89012' },
    { id: 'bri', name: 'BRI (BRIVA / BRImo)', prefix: '88201' },
    { id: 'bni', name: 'BNI (Bank Negara Indonesia)', prefix: '88102' },
    { id: 'btn', name: 'BTN (Bank Tabungan Negara)', prefix: '88501' },
    { id: 'bsi', name: 'BSI (Bank Syariah Indonesia)', prefix: '88701' },
  ];

  // If cart is empty - now evaluated AFTER all hook declarations!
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

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setReadinessSuccess('');

    if (!currentUser?.uid) {
      setErrorMessage('Anda harus masuk/login terlebih dahulu untuk membuat pesanan.');
      navigate('/masuk?redirect=/checkout');
      return;
    }

    if (items.length === 0) {
      setErrorMessage('Keranjang belanja Anda masih kosong.');
      return;
    }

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

    const paymentMethod: PaymentMethod = 
      paymentCategory === 'qris' 
        ? 'qris_simulated' 
        : paymentCategory === 'cod' 
        ? 'cod_simulated' 
        : 'bank_transfer_simulated';

    try {
      const createdOrder = await firebaseOrderService.createOrder({
        orderId: persistentOrderIdRef.current,
        customerUid: currentUser.uid,
        customerSnapshot: {
          name: name.trim(),
          email: email.trim() || currentUser.email || `${phone.replace(/[^0-9]/g, '')}@pembeli.warungpojok`,
          phone: phone.trim(),
        },
        fulfillmentType,
        deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress.trim() : undefined,
        customerNote: customerNote.trim() || undefined,
        couponCode: couponCode || undefined,
        paymentMethod,
        cartItems: items,
      });

      // Clear cart locally as well
      clearCart();
      if (typeof window !== 'undefined' && window.sessionStorage) {
        try {
          window.sessionStorage.removeItem('wp_active_checkout_order_id');
        } catch {
          // ignore
        }
      }
      setIsSubmitting(false);

      // Navigate to simulated payment screen
      navigate(`/pembayaran/${createdOrder.id}`);
    } catch (err) {
      setIsSubmitting(false);
      setErrorMessage(err instanceof Error ? err.message : String(err));
    }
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

      {readinessSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2 shadow-xs">
          <ShieldCheck className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{readinessSuccess}</span>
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
                
                {/* Saved Addresses Selector */}
                {savedAddresses.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block font-bold text-stone-700 dark:text-stone-300">
                        Pilih Alamat Pengantaran:
                      </label>
                      <Link
                        to="/akun/alamat"
                        className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>Kelola Alamat ({savedAddresses.length})</span>
                      </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {savedAddresses.map((addr) => {
                        const isChosen = selectedAddressId === addr.id;
                        return (
                          <div
                            key={addr.id || `addr-${addr.recipientName}-${addr.phone}`}
                            onClick={() => {
                              setSelectedAddressId(addr.id);
                              setName(addr.recipientName || '');
                              setPhone(addr.phone || '');
                              setDeliveryAddress(formatAddressString(addr));
                            }}
                            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative ${
                              isChosen
                                ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-2xs ring-1 ring-emerald-700'
                                : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/60 hover:border-emerald-300'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-extrabold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-md bg-stone-200 dark:bg-stone-700 text-[10px] font-bold">
                                  {addr.label}
                                </span>
                                <span className="truncate">{addr.recipientName}</span>
                              </span>
                              {addr.isDefault && (
                                <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.2 rounded">
                                  Utama
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
                              {addr.streetDetails}
                            </p>
                            <p className="text-[10px] text-stone-400 mt-1">
                              {addr.subdistrict}, {addr.city}
                            </p>
                          </div>
                        );
                      })}

                      {/* Option for custom address */}
                      <div
                        onClick={() => setSelectedAddressId('custom')}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-center ${
                          selectedAddressId === 'custom'
                            ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-2xs ring-1 ring-emerald-700'
                            : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/60 hover:border-emerald-300'
                        }`}
                      >
                        <span className="font-bold text-stone-900 dark:text-stone-100 mb-0.5">
                          ✍️ Tulis Alamat Lain
                        </span>
                        <p className="text-[10px] text-stone-500">
                          Ketik alamat baru atau titip antar ke tetangga/saudara
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Detail Alamat Pengantaran Terpilih *
                  </label>
                  <textarea
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => {
                      setDeliveryAddress(e.target.value);
                      if (selectedAddressId !== 'custom') {
                        setSelectedAddressId('custom');
                      }
                    }}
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

            {/* 3 Streamlined Payment Categories */}
            <div className="space-y-3">
              
              {/* Category 1: QRIS */}
              <div
                onClick={() => setPaymentCategory('qris')}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  paymentCategory === 'qris'
                    ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-xs ring-1 ring-emerald-700/50'
                    : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      paymentCategory === 'qris'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                    }`}>
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                          1. QRIS (Simulasi Instan)
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
                          Paling Praktis
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        Scan kode QR melalui GoPay, OVO, Dana, ShopeePay, BCA Mobile, atau semua m-Banking.
                      </p>
                    </div>
                  </div>

                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 ${
                    paymentCategory === 'qris'
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-stone-300 dark:border-stone-600'
                  }`}>
                    {paymentCategory === 'qris' && <Check className="w-3 h-3" />}
                  </div>
                </div>

                {/* QRIS Instructions & Mock Graphic */}
                {paymentCategory === 'qris' && (
                  <div className="mt-3 pt-3 border-t border-emerald-200/80 dark:border-emerald-900/60 flex items-center gap-4 text-xs">
                    <div className="w-16 h-16 bg-white p-1 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center justify-center shrink-0 shadow-xs">
                      <QrCode className="w-12 h-12 text-stone-800" />
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-300 space-y-0.5">
                      <p className="font-semibold text-emerald-900 dark:text-emerald-300">
                        ✓ QR Code simulasi akan otomatis muncul setelah checkout dibuat.
                      </p>
                      <p className="text-stone-400">
                        Verifikasi otomatis dalam hitungan detik tanpa biaya admin.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Category 2: COD (Cash on Delivery) */}
              <div
                onClick={() => setPaymentCategory('cod')}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  paymentCategory === 'cod'
                    ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-xs ring-1 ring-emerald-700/50'
                    : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      paymentCategory === 'cod'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                    }`}>
                      <Banknote className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                          2. Bayar di Tempat (COD)
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 text-[10px] font-bold">
                          Bisa Tunai
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        Bayar tunai pas ke kurir warung saat paket sembako sampai di teras rumah Anda.
                      </p>
                    </div>
                  </div>

                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 ${
                    paymentCategory === 'cod'
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-stone-300 dark:border-stone-600'
                  }`}>
                    {paymentCategory === 'cod' && <Check className="w-3 h-3" />}
                  </div>
                </div>

                {paymentCategory === 'cod' && (
                  <div className="mt-3 pt-3 border-t border-emerald-200/80 dark:border-emerald-900/60 text-[11px] text-stone-600 dark:text-stone-300">
                    <p className="font-medium text-emerald-900 dark:text-emerald-300">
                      💡 Mohon siapkan uang pas sebesar <strong>{formatRupiah(finalGrandTotal)}</strong> saat kurir mengantarkan sembako.
                    </p>
                  </div>
                )}
              </div>

              {/* Category 3: Transfer Bank (Virtual Account) */}
              <div
                onClick={() => setPaymentCategory('bank_transfer')}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  paymentCategory === 'bank_transfer'
                    ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-xs ring-1 ring-emerald-700/50'
                    : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      paymentCategory === 'bank_transfer'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                    }`}>
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                          3. Transfer Bank (Virtual Account)
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-[10px] font-bold">
                          6 Bank Pilihan
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        Pilih bank tujuan untuk mendapatkan nomor Virtual Account demo.
                      </p>
                    </div>
                  </div>

                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 ${
                    paymentCategory === 'bank_transfer'
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-stone-300 dark:border-stone-600'
                  }`}>
                    {paymentCategory === 'bank_transfer' && <Check className="w-3 h-3" />}
                  </div>
                </div>

                {/* Bank Dropdown Selector & VA Demo Details */}
                {paymentCategory === 'bank_transfer' && (
                  <div className="mt-3 pt-3 border-t border-emerald-200/80 dark:border-emerald-900/60 space-y-3" onClick={(e) => e.stopPropagation()}>
                    <div className="text-xs">
                      <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                        Pilih Bank Tujuan:
                      </label>
                      <select
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 text-stone-900 dark:text-stone-100 text-xs font-semibold focus:outline-none focus:border-emerald-600 cursor-pointer"
                      >
                        {BANK_LIST.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Dynamic Demo Virtual Account Preview */}
                    {(() => {
                      const curBank = BANK_LIST.find((b) => b.id === selectedBank) || BANK_LIST[0];
                      const cleanPhone = (phone || '').replace(/[^0-9]/g, '');
                      const phoneSuffix = cleanPhone.length >= 7 ? cleanPhone.slice(-7) : cleanPhone.padEnd(7, '0') || '1234567';
                      const demoVa = `${curBank.prefix}${phoneSuffix}`;
                      return (
                        <div className="p-3 rounded-xl bg-stone-100/90 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs space-y-1">
                          <div className="flex justify-between items-center text-[11px] text-stone-500">
                            <span>Nomor Virtual Account Demo:</span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">Verifikasi Otomatis</span>
                          </div>
                          <p className="font-mono font-black text-sm text-stone-900 dark:text-stone-100 tracking-wider">
                            {demoVa}
                          </p>
                          <p className="text-[10px] text-stone-400">
                            Atas Nama: <strong>WarungPojok Sembako / {name || 'Pelanggan'}</strong>
                          </p>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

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
              {items.map((item: any) => {
                const itemKey = `${item.productId}-${item.optionId}`;
                const price = item.optionSnapshot?.price || 0;
                const qty = item.quantity || 1;
                const lineTotal = price * qty;
                const imageUrl = item.productSnapshot?.imageUrl || '';
                const productName = item.productSnapshot?.name || 'Produk Sembako';
                const optionLabel = item.optionSnapshot?.label || 'Satuan';

                return (
                  <div key={itemKey} className="py-2.5 flex items-center gap-3 text-xs">
                    <img
                      src={imageUrl}
                      alt={productName}
                      className="w-10 h-10 object-cover rounded-lg bg-stone-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {productName}
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        {optionLabel} × {qty}
                      </p>
                    </div>
                    <span className="font-bold text-stone-900 dark:text-stone-100 shrink-0 tabular-nums">
                      {formatRupiah(lineTotal)}
                    </span>
                  </div>
                );
              })}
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
