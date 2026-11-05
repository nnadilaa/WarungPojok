import React from 'react';
import { 
  Home, 
  Building2, 
  MapPin, 
  Check, 
  Pencil, 
  Trash2, 
  Star,
  Phone
} from 'lucide-react';
import { SavedAddress } from '../../types';

interface AddressCardProps {
  address: SavedAddress;
  onEdit: (address: SavedAddress) => void;
  onDelete: (address: SavedAddress) => void;
  onSetDefault?: (address: SavedAddress) => void;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (address: SavedAddress) => void;
}

export const AddressCard: React.FC<AddressCardProps> = ({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  selectable = false,
  selected = false,
  onSelect,
}) => {
  const isOffice = address.label.toLowerCase() === 'kantor';
  const isHome = address.label.toLowerCase() === 'rumah';

  return (
    <div
      onClick={selectable && onSelect ? () => onSelect(address) : undefined}
      className={`p-5 sm:p-6 rounded-3xl border transition-all text-xs relative ${
        selectable
          ? selected
            ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-xs ring-1 ring-emerald-700 cursor-pointer'
            : 'border-stone-200/90 dark:border-stone-800 bg-white dark:bg-[#15201d] hover:border-emerald-300 dark:hover:border-emerald-800 cursor-pointer'
          : 'border-stone-200/90 dark:border-stone-800 bg-white dark:bg-[#15201d] shadow-xs'
      }`}
    >
      {/* Top Header: Label & Default Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
        <div className="flex items-center gap-2">
          {/* Label Badge */}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-bold text-[11px]">
            {isHome ? (
              <Home className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            ) : isOffice ? (
              <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            ) : (
              <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            )}
            <span>{address.label}</span>
          </span>

          {/* Default Badge */}
          {address.isDefault && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-bold text-[10px] border border-emerald-300 dark:border-emerald-800">
              <Star className="w-3 h-3 fill-emerald-700 text-emerald-700 dark:fill-emerald-400 dark:text-emerald-400" />
              <span>Alamat Utama</span>
            </span>
          )}
        </div>

        {/* Selection Checkmark if in selection mode */}
        {selectable && (
          <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
            selected 
              ? 'border-emerald-700 bg-emerald-700 text-white' 
              : 'border-stone-300 dark:border-stone-600'
          }`}>
            {selected && <Check className="w-3 h-3" />}
          </div>
        )}
      </div>

      {/* Recipient & Contact */}
      <div className="py-3 space-y-1">
        <div className="flex items-center gap-2">
          <h4 className="font-extrabold text-sm text-stone-900 dark:text-stone-100">
            {address.recipientName}
          </h4>
          <span className="text-stone-300 dark:text-stone-700">•</span>
          <span className="text-stone-600 dark:text-stone-400 flex items-center gap-1 font-mono text-[11px]">
            <Phone className="w-3 h-3 text-stone-400" />
            <span>{address.phone}</span>
          </span>
        </div>

        {/* Street Details */}
        <p className="text-stone-700 dark:text-stone-300 font-medium leading-relaxed">
          {address.streetDetails}
        </p>

        {/* Area Breakdown */}
        <p className="text-stone-400 text-[11px] leading-relaxed">
          Kel. {address.subdistrict}, Kec. {address.district}, {address.city}, {address.province} {address.postalCode}
        </p>
      </div>

      {/* Action Buttons */}
      <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          {!address.isDefault && onSetDefault && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSetDefault(address);
              }}
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-300 hover:underline flex items-center gap-1"
            >
              <Star className="w-3 h-3" />
              <span>Jadikan Alamat Utama</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(address);
            }}
            className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Pencil className="w-3 h-3 text-stone-400" />
            <span>Ubah</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(address);
            }}
            className="px-3 py-1.5 rounded-xl border border-red-200/80 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Trash2 className="w-3 h-3" />
            <span>Hapus</span>
          </button>
        </div>
      </div>
    </div>
  );
};
