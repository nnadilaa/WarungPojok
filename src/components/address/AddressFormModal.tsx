import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  MapPin, 
  Home, 
  Building2, 
  User, 
  Phone, 
  Save, 
  Check, 
  AlertCircle 
} from 'lucide-react';
import { SavedAddress } from '../../types';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';

interface AddressFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<SavedAddress, 'id' | 'createdAt' | 'updatedAt'>) => void;
  initialData?: SavedAddress | null;
  userId: string;
}

export const AddressFormModal: React.FC<AddressFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  userId,
}) => {
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [labelCategory, setLabelCategory] = useState<'Rumah' | 'Kantor' | 'Lainnya'>('Rumah');
  const [customLabel, setCustomLabel] = useState('');
  const [province, setProvince] = useState('DKI Jakarta');
  const [city, setCity] = useState('Jakarta Selatan');
  const [district, setDistrict] = useState('Tebet');
  const [subdistrict, setSubdistrict] = useState('Tebet Barat');
  const [postalCode, setPostalCode] = useState('12810');
  const [streetDetails, setStreetDetails] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  useEffect(() => {
    if (initialData) {
      setRecipientName(initialData.recipientName);
      setPhone(initialData.phone);
      if (['Rumah', 'Kantor'].includes(initialData.label)) {
        setLabelCategory(initialData.label as 'Rumah' | 'Kantor');
        setCustomLabel('');
      } else {
        setLabelCategory('Lainnya');
        setCustomLabel(initialData.label);
      }
      setProvince(initialData.province);
      setCity(initialData.city);
      setDistrict(initialData.district);
      setSubdistrict(initialData.subdistrict);
      setPostalCode(initialData.postalCode);
      setStreetDetails(initialData.streetDetails);
      setIsDefault(initialData.isDefault);
    } else {
      setRecipientName('');
      setPhone('');
      setLabelCategory('Rumah');
      setCustomLabel('');
      setProvince('DKI Jakarta');
      setCity('Jakarta Selatan');
      setDistrict('Tebet');
      setSubdistrict('Tebet Barat');
      setPostalCode('12810');
      setStreetDetails('');
      setIsDefault(false);
    }
    setErrorMsg('');
  }, [initialData, isOpen]);

  if (!shouldRender) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!recipientName.trim()) {
      setErrorMsg('Nama penerima wajib diisi.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Nomor telepon / WhatsApp wajib diisi.');
      return;
    }
    if (!streetDetails.trim() || streetDetails.trim().length < 8) {
      setErrorMsg('Mohon isi alamat jalan, nomor rumah, dan patokan dengan jelas.');
      return;
    }
    if (!postalCode.trim()) {
      setErrorMsg('Kode pos wajib diisi.');
      return;
    }

    const finalLabel = labelCategory === 'Lainnya' 
      ? (customLabel.trim() || 'Lainnya') 
      : labelCategory;

    setIsSubmitting(true);

    try {
      onSave({
        userId,
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        label: finalLabel,
        province: province.trim(),
        city: city.trim(),
        district: district.trim(),
        subdistrict: subdistrict.trim(),
        postalCode: postalCode.trim(),
        streetDetails: streetDetails.trim(),
        isDefault,
      });
      setIsSubmitting(false);
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err.message || 'Gagal menyimpan alamat.');
    }
  };

  const modalContent = (
    <div 
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 flex items-center justify-center p-4 bg-stone-900/65 dark:bg-black/80 backdrop-blur-xs overflow-y-auto ${
        isClosing ? 'wp-backdrop-exit' : 'wp-backdrop-enter'
      }`}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={!isSubmitting && !isClosing ? onClose : undefined}
    >
      <div 
        className={`relative w-full max-w-xl bg-white dark:bg-[#15201d] rounded-3xl p-6 sm:p-8 border border-stone-200/90 dark:border-stone-800 shadow-2xl my-auto space-y-6 wp-theme-surface ${
          isClosing ? 'wp-modal-exit' : 'wp-modal-enter'
        }`}
        style={{
          width: 'calc(100% - 32px)',
          maxWidth: '576px',
          maxHeight: 'calc(100vh - 48px)',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-stone-900 dark:text-stone-100 tracking-tight">
                {initialData ? 'Ubah Alamat Pengiriman' : 'Tambah Alamat Baru'}
              </h3>
              <p className="text-xs text-stone-500">
                Lengkapi rincian alamat rumah atau kantor untuk pengantaran kurir WarungPojok.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* Label selector: Rumah, Kantor, Lainnya */}
          <div>
            <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1.5">
              Label Alamat *
            </label>
            <div className="flex items-center gap-2">
              {[
                { id: 'Rumah', icon: Home },
                { id: 'Kantor', icon: Building2 },
                { id: 'Lainnya', icon: MapPin },
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = labelCategory === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLabelCategory(item.id as any)}
                    className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? 'border-emerald-700 bg-emerald-700 text-white shadow-xs'
                        : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.id}</span>
                  </button>
                );
              })}
            </div>

            {labelCategory === 'Lainnya' && (
              <div className="mt-2">
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Contoh: Kosan / Toko / Rumah Orang Tua"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                />
              </div>
            )}
          </div>

          {/* Row: Recipient & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1.5">
                Nama Penerima *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nama Lengkap Penerima"
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1.5">
                Nomor Telepon / WhatsApp *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-3456-7890"
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Detail Jalan & Nomor Rumah */}
          <div>
            <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1.5">
              Detail Alamat Lengkap *
            </label>
            <textarea
              rows={3}
              value={streetDetails}
              onChange={(e) => setStreetDetails(e.target.value)}
              placeholder="Nama jalan, nomor rumah, RT/RW, dan patokan kurir (cth: Jl. Kemuning Raya No. 14, pagar hitam depan pos ronda)..."
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 transition-colors"
            />
          </div>

          {/* Location Area Fields: Kecamatan, Kelurahan, Kota, Kode Pos */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-stone-600 dark:text-stone-400 mb-1">
                Kecamatan
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-600 dark:text-stone-400 mb-1">
                Kelurahan
              </label>
              <input
                type="text"
                value={subdistrict}
                onChange={(e) => setSubdistrict(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-600 dark:text-stone-400 mb-1">
                Kode Pos
              </label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-600 dark:text-stone-400 mb-1">
                Kota / Kabupaten
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-600 dark:text-stone-400 mb-1">
                Provinsi
              </label>
              <input
                type="text"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          {/* Checkbox: Jadikan alamat utama */}
          <div className="pt-2">
            <label className="flex items-center gap-2.5 text-xs text-stone-700 dark:text-stone-300 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
              />
              <span>Jadikan sebagai alamat utama pengiriman belanjaan</span>
            </label>
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-xs font-semibold hover:bg-stone-50 transition-colors"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Alamat'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
