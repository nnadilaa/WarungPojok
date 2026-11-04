import React from 'react';
import { Check, Tag } from 'lucide-react';
import { SaleOption } from '../../types';
import { formatRupiah } from '../../utils';

interface SaleOptionSelectorProps {
  saleOptions: SaleOption[];
  selectedOption: SaleOption;
  onSelectOption: (option: SaleOption) => void;
  baseUnitLabel: string;
}

export const SaleOptionSelector: React.FC<SaleOptionSelectorProps> = ({
  saleOptions,
  selectedOption,
  onSelectOption,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-emerald-600" />
          <span>Pilih Jumlah & Paket Hemat:</span>
        </label>
        <span className="text-[11px] text-stone-500 dark:text-stone-400">
          Pilih sesuai kebutuhan dapur
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {saleOptions.map((option) => {
          const isSelected = selectedOption.id === option.id;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelectOption(option)}
              className={`p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-600/30'
                  : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:hover:border-stone-600 bg-white dark:bg-[#131c1a]'
              }`}
            >
              <div>
                {/* Badge if present */}
                {option.badge && (
                  <span className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-700 text-white mb-1.5">
                    {option.badge}
                  </span>
                )}

                <div className="flex items-center justify-between gap-1">
                  <h4 className="font-bold text-xs text-stone-900 dark:text-stone-100">
                    {option.label}
                  </h4>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-stone-300 dark:border-stone-600'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                </div>

                {option.description && (
                  <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-1 line-clamp-2">
                    {option.description}
                  </p>
                )}
              </div>

              <div className="mt-2.5 pt-2 border-t border-stone-100 dark:border-stone-800/80">
                <div className="font-extrabold text-xs text-stone-900 dark:text-stone-100 num-tabular">
                  {formatRupiah(option.price)}
                </div>
                {option.originalPrice && (
                  <div className="text-[10px] text-stone-400 line-through num-tabular">
                    {formatRupiah(option.originalPrice)}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
