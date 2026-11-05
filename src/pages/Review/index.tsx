import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Star, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft, 
  Sparkles, 
  Receipt,
  Store,
  ShieldCheck
} from 'lucide-react';
import { storeService } from '../../services/storeService';
import { reviewService } from '../../services/reviewService';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate } from '../../utils';

export const ReviewPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const order = storeService.getOrderById(orderId || '');

  // Track review form state per product
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [hoverRatings, setHoverRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submittedIds, setSubmittedIds] = useState<Record<string, boolean>>({});
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  if (!order) {
    return (
      <div className="py-20 text-center max-w-md mx-auto space-y-4 px-4">
        <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
          Pesanan Tidak Ditemukan
        </h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          Pesanan yang ingin Anda beri ulasan tidak ditemukan di sistem.
        </p>
        <Link
          to="/akun/pesanan"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-800 text-white rounded-full text-xs font-semibold hover:bg-emerald-900 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Riwayat Pesanan</span>
        </Link>
      </div>
    );
  }

  const ratingLabels: Record<number, string> = {
    1: 'Sangat Kecewa',
    2: 'Kurang Puas',
    3: 'Cukup',
    4: 'Puas & Segar',
    5: 'Sangat Puas! ⭐',
  };

  const handleRatingChange = (productId: string, star: number) => {
    setRatings((prev) => ({ ...prev, [productId]: star }));
  };

  const handleCommentChange = (productId: string, text: string) => {
    setComments((prev) => ({ ...prev, [productId]: text }));
  };

  const handleSubmitReview = (productId: string, productName: string, productImage: string) => {
    const star = ratings[productId] || 5;
    const comment = comments[productId] || 'Produk sembako sangat bagus dan segar!';

    reviewService.submitReview({
      orderId: order.id,
      orderNumber: order.orderNumber,
      productId,
      productName,
      productImage,
      userId: currentUser?.uid || 'cust-demo',
      userName: currentUser?.name || order.customerSnapshot.name || 'Pelanggan Setia',
      rating: star,
      comment,
    });

    setSubmittedIds((prev) => ({ ...prev, [productId]: true }));
    setFeedbackNotice(`Terima kasih! Ulasan untuk "${productName}" berhasil disimpan.`);
    setTimeout(() => setFeedbackNotice(null), 4000);
  };

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto px-4 sm:px-6">
      
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 pt-2">
        <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <Link to="/akun/pesanan" className="hover:text-emerald-700 dark:hover:text-emerald-400">
          Riwayat Pesanan
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="font-semibold text-stone-900 dark:text-stone-100">
          Beri Ulasan Produk
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Beri Ulasan Pesanan
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Bagikan penilaian Anda terhadap kualitas sembako dan pelayanan kurir WarungPojok.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold self-start sm:self-auto shadow-xs">
          <Receipt className="w-4 h-4" />
          <span>Pesanan: {order.orderNumber}</span>
        </div>
      </div>

      {/* Success Notification Alert */}
      {feedbackNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-700 text-white text-xs font-medium flex items-center justify-between shadow-md animate-in fade-in">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>{feedbackNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackNotice(null)}
            className="text-emerald-200 hover:text-white font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* Order Info Card */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="text-stone-400 block text-[11px]">Tanggal Pemesanan:</span>
          <span className="font-semibold text-stone-900 dark:text-stone-100">
            {formatDate(order.createdAt)}
          </span>
        </div>
        <div>
          <span className="text-stone-400 block text-[11px]">Penerima & Pengantaran:</span>
          <span className="font-semibold text-stone-900 dark:text-stone-100">
            {order.customerSnapshot.name} • {order.fulfillmentType === 'delivery' ? 'Diantar Kurir Warung' : 'Ambil Sendiri'}
          </span>
        </div>
        <div>
          <span className="text-stone-400 block text-[11px]">Status:</span>
          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Selesai Diterima</span>
          </span>
        </div>
      </div>

      {/* Review Cards for each product in this order */}
      <div className="space-y-4">
        {order.items.map((item, idx) => {
          const liveProduct = storeService.getProductById(item.productId);
          const productImage = item.imageUrlSnapshot || liveProduct?.imageUrls[0] || 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=600&auto=format&fit=crop&q=80';
          
          const alreadyReviewed = reviewService.hasUserReviewedProductInOrder(order.id, item.productId) || submittedIds[item.productId];
          const activeScore = ratings[item.productId] || 5;
          const hoverScore = hoverRatings[item.productId] || 0;
          const displayScore = hoverScore || activeScore;

          return (
            <div
              key={idx}
              className="p-6 rounded-3xl bg-white dark:bg-[#15201d] border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4"
            >
              {/* Product Info Row */}
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-3">
                  <img
                    src={productImage}
                    alt={item.productNameSnapshot}
                    className="w-14 h-14 rounded-2xl object-cover bg-stone-100 dark:bg-stone-800 shrink-0 border border-stone-200/60 dark:border-stone-700"
                  />
                  <div>
                    <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
                      {item.productNameSnapshot}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Varian: <strong>{item.optionLabelSnapshot}</strong> ({item.quantity} barang)
                    </p>
                  </div>
                </div>

                {alreadyReviewed && (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Sudah Diulas</span>
                  </span>
                )}
              </div>

              {/* Star Rating Interactive Selector */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-stone-700 dark:text-stone-300 block">
                  Beri Rating Kualitas:
                </span>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        disabled={alreadyReviewed}
                        onClick={() => handleRatingChange(item.productId, star)}
                        onMouseEnter={() => !alreadyReviewed && setHoverRatings((prev) => ({ ...prev, [item.productId]: star }))}
                        onMouseLeave={() => !alreadyReviewed && setHoverRatings((prev) => ({ ...prev, [item.productId]: 0 }))}
                        className="p-1 text-stone-300 hover:text-amber-400 focus:outline-none transition-transform hover:scale-110 disabled:cursor-default disabled:hover:scale-100"
                      >
                        <Star
                          className={`w-7 h-7 ${
                            star <= displayScore
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-stone-300 dark:text-stone-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg">
                    {ratingLabels[displayScore]}
                  </span>
                </div>
              </div>

              {/* Comment Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Ulasan & Testimoni (Opsional):
                </label>
                <textarea
                  rows={2}
                  disabled={alreadyReviewed}
                  value={comments[item.productId] ?? ''}
                  onChange={(e) => handleCommentChange(item.productId, e.target.value)}
                  placeholder="Ceritakan kepuasan Anda terhadap rasa, kesegaran telur/sayur, atau kemasan kurir..."
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>

              {/* Submit Individual Review */}
              {!alreadyReviewed && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => handleSubmitReview(item.productId, item.productNameSnapshot, productImage)}
                    className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5"
                  >
                    <Star className="w-3.5 h-3.5 fill-white text-white" />
                    <span>Kirim Ulasan Produk Ini</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Back to Order History Action */}
      <div className="flex justify-between items-center pt-4">
        <Link
          to="/akun/pesanan"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Riwayat Pesanan</span>
        </Link>
      </div>

    </div>
  );
};
