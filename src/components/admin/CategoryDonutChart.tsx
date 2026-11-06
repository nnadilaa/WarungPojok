import React, { useState } from 'react';
import { formatRupiah } from '../../utils';
import { PieChart } from 'lucide-react';

export interface CategorySalesData {
  id: string;
  name: string;
  sales: number;
  percentage: number;
  color: string;
}

interface CategoryDonutChartProps {
  data: CategorySalesData[];
  totalSales: number;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  data,
  totalSales,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const size = 240;
  const strokeWidth = 34;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  // Filter out zero sales if total > 0, or show all if total = 0
  const activeSlices = data.filter((d) => d.sales > 0);

  // Fallback empty state if no sales yet
  if (totalSales === 0 || activeSlices.length === 0) {
    return (
      <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs flex flex-col justify-between h-full min-h-[340px]">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
              Penjualan per Kategori
            </h3>
            <p className="text-[11px] text-stone-400">7 Kategori Utama Sembako</p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center">
            <PieChart className="w-4 h-4" />
          </div>
        </div>
        <div className="py-12 text-center text-xs text-stone-400 my-auto">
          <PieChart className="w-8 h-8 mx-auto text-stone-300 dark:text-stone-600 mb-2" />
          <p>Belum ada transaksi berstatus lunas pada periode ini.</p>
        </div>
      </div>
    );
  }

  // Calculate cumulative offsets for SVG strokeDasharray
  let accumulatedPercent = 0;
  const slicesWithAngles = activeSlices.map((item) => {
    const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
    accumulatedPercent += item.percentage;
    return {
      ...item,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const activeHover = hoveredIndex !== null ? activeSlices[hoveredIndex] : null;

  return (
    <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs flex flex-col justify-start space-y-3.5 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-stone-100 dark:border-stone-800/80">
        <div>
          <h3 className="font-extrabold text-sm sm:text-base text-stone-900 dark:text-stone-100">
            Penjualan per Kategori
          </h3>
          <p className="text-[11px] text-stone-400">
            Distribusi kontribusi omzet sembako
          </p>
        </div>
        <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 flex items-center justify-center">
          <PieChart className="w-4 h-4" />
        </div>
      </div>

      {/* Donut graphic & responsive 2-column grid layout */}
      <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr] items-center gap-5 pt-1">
        {/* SVG Donut Circle */}
        <div className="relative w-36 h-36 sm:w-40 sm:h-40 mx-auto shrink-0">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90 select-none">
            {/* Background ring */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-stone-100 dark:text-stone-800/80"
            />

            {/* Slices */}
            {slicesWithAngles.map((slice, idx) => {
              const isHovered = hoveredIndex === idx;
              return (
                <circle
                  key={slice.id}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={slice.strokeDasharray}
                  strokeDashoffset={slice.strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              );
            })}
          </svg>

          {/* Center Info in Donut */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2 pointer-events-none">
            {activeHover ? (
              <>
                <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 leading-tight px-1 max-w-[100px] line-clamp-1">
                  {activeHover.name}
                </span>
                <span className="text-xs sm:text-sm font-black text-stone-900 dark:text-stone-100 num-tabular my-0.5">
                  {activeHover.percentage}%
                </span>
                <span className="text-[10px] text-emerald-600 font-bold leading-tight px-1 max-w-[105px] truncate">
                  {formatRupiah(activeHover.sales)}
                </span>
              </>
            ) : (
              <>
                <span className="text-[10px] font-bold text-stone-400">Total Omzet</span>
                <span className="text-xs sm:text-sm font-black text-stone-900 dark:text-stone-100 num-tabular my-0.5">
                  {formatRupiah(totalSales)}
                </span>
                <span className="text-[10px] text-emerald-600 font-bold">100% Lunas</span>
              </>
            )}
          </div>
        </div>

        {/* Legend List: Dedicated 4-column grid (Dot, Category Name, Amount, Percentage) prevents any collision */}
        <div className="w-full space-y-1.5 text-xs min-w-0">
          {activeSlices.map((item, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <div
                key={item.id}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`grid grid-cols-[auto_1fr_auto_auto] items-center gap-2.5 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  isHovered ? 'bg-stone-100 dark:bg-stone-800/80 font-bold' : 'hover:bg-stone-50 dark:hover:bg-stone-800/40'
                }`}
              >
                {/* 1. Color Dot */}
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />

                {/* 2. Category Name: truncate with tooltip */}
                <span 
                  className="text-stone-700 dark:text-stone-300 font-medium text-xs truncate min-w-0" 
                  title={item.name}
                >
                  {item.name}
                </span>

                {/* 3. Sales Amount: whitespace-nowrap, never clipped */}
                <span className="font-extrabold text-stone-900 dark:text-stone-100 num-tabular text-xs whitespace-nowrap pl-1">
                  {formatRupiah(item.sales)}
                </span>

                {/* 4. Percentage: fixed clean right-aligned column */}
                <span className="text-xs text-stone-400 font-semibold w-10 text-right num-tabular whitespace-nowrap">
                  {item.percentage}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
