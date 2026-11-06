import React, { useState } from 'react';
import { formatRupiah } from '../../utils';
import { TrendingUp, Calendar, ShoppingBag } from 'lucide-react';

export interface ChartDataPoint {
  date: string;
  label: string;
  revenue: number;
  orderCount: number;
}

interface SalesRevenueChartProps {
  data: ChartDataPoint[];
  period: string;
  onPeriodChange?: (period: 'today' | '7d' | '30d' | 'month' | 'all') => void;
  totalRevenue: number;
  growth?: number;
}

export const SalesRevenueChart: React.FC<SalesRevenueChartProps> = ({
  data,
  period,
  onPeriodChange,
  totalRevenue,
  growth,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const width = 720;
  const height = 280;
  const paddingX = 45;
  const paddingTop = 30;
  const paddingBottom = 40;

  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingTop - paddingBottom;

  // Max values
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 100000);
  const maxOrders = Math.max(...data.map((d) => d.orderCount), 1);

  // Helper coordinate calculators
  const getX = (index: number) => {
    if (data.length <= 1) return paddingX + chartWidth / 2;
    return paddingX + (index / (data.length - 1)) * chartWidth;
  };

  const getYRevenue = (revenue: number) => {
    const ratio = revenue / (maxRevenue * 1.15); // Add 15% headroom
    return paddingTop + chartHeight - ratio * chartHeight;
  };

  // Generate smooth cubic bezier SVG path
  const generatePath = () => {
    if (data.length === 0) return '';
    if (data.length === 1) {
      const x = getX(0);
      const y = getYRevenue(data[0].revenue);
      return `M ${x} ${y} L ${x + 1} ${y}`;
    }

    let d = `M ${getX(0)} ${getYRevenue(data[0].revenue)}`;
    for (let i = 0; i < data.length - 1; i++) {
      const x0 = getX(i);
      const y0 = getYRevenue(data[i].revenue);
      const x1 = getX(i + 1);
      const y1 = getYRevenue(data[i + 1].revenue);

      const cx1 = x0 + (x1 - x0) / 2;
      const cy1 = y0;
      const cx2 = x0 + (x1 - x0) / 2;
      const cy2 = y1;

      d += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x1} ${y1}`;
    }
    return d;
  };

  const linePath = generatePath();
  const areaPath = data.length > 0
    ? `${linePath} L ${getX(data.length - 1)} ${paddingTop + chartHeight} L ${getX(0)} ${paddingTop + chartHeight} Z`
    : '';

  // Y-axis grid lines (4 horizontal lines)
  const yAxisTicks = [0, 0.33, 0.66, 1].map((pct) => {
    const val = maxRevenue * pct;
    const y = paddingTop + chartHeight - pct * chartHeight;
    return { val, y };
  });

  const activePoint = hoveredIndex !== null && data[hoveredIndex] ? data[hoveredIndex] : null;

  return (
    <div className="bg-white dark:bg-[#15201d] rounded-3xl p-5 sm:p-6 border border-stone-200/90 dark:border-stone-800 shadow-xs space-y-4">
      {/* Chart Header with Non-overlapping Responsive Layout */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-stone-100 dark:border-stone-800/80">
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <h3 className="font-extrabold text-base text-stone-900 dark:text-stone-100">
              Grafik Pendapatan & Penjualan
            </h3>
            {growth !== undefined && growth !== 0 && (
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 ${
                growth > 0
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
              }`}>
                <TrendingUp className="w-3 h-3" />
                <span>{growth > 0 ? `+${growth.toFixed(1)}%` : `${growth.toFixed(1)}%`}</span>
              </span>
            )}
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-400 mt-1 num-tabular flex items-baseline flex-wrap gap-x-2">
            <span>{formatRupiah(totalRevenue)}</span>
            <span className="text-xs font-semibold text-stone-400 whitespace-nowrap">
              (Total periode terpilih)
            </span>
          </div>
        </div>

        {/* Period Selector Tabs: Explicitly shrink-0 and whitespace-nowrap to avoid squishing */}
        {onPeriodChange && (
          <div className="flex items-center flex-wrap gap-1 bg-stone-100 dark:bg-stone-800/70 p-1 rounded-2xl text-xs font-bold text-stone-600 dark:text-stone-300 shrink-0 self-start lg:self-auto max-w-full">
            <button
              type="button"
              onClick={() => onPeriodChange('today')}
              className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                period === 'today'
                  ? 'bg-white dark:bg-[#15201d] text-emerald-700 dark:text-emerald-400 shadow-xs font-extrabold'
                  : 'hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => onPeriodChange('7d')}
              className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                period === '7d'
                  ? 'bg-white dark:bg-[#15201d] text-emerald-700 dark:text-emerald-400 shadow-xs font-extrabold'
                  : 'hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              7 Hari
            </button>
            <button
              type="button"
              onClick={() => onPeriodChange('30d')}
              className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                period === '30d'
                  ? 'bg-white dark:bg-[#15201d] text-emerald-700 dark:text-emerald-400 shadow-xs font-extrabold'
                  : 'hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              30 Hari
            </button>
            <button
              type="button"
              onClick={() => onPeriodChange('month')}
              className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                period === 'month'
                  ? 'bg-white dark:bg-[#15201d] text-emerald-700 dark:text-emerald-400 shadow-xs font-extrabold'
                  : 'hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Bulan Ini
            </button>
          </div>
        )}
      </div>

      {/* SVG Canvas with Interactive Area */}
      <div className="relative w-full aspect-16/7 sm:aspect-16/6 min-h-[220px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible select-none"
        >
          <defs>
            {/* Emerald Gradient for the Area */}
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.35" />
              <stop offset="60%" stopColor="#10b981" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
            
            {/* Shadow for hover marker */}
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#059669" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Grid lines and Y labels */}
          {yAxisTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={paddingX}
                y1={tick.y}
                x2={width - paddingX}
                y2={tick.y}
                stroke="currentColor"
                strokeDasharray="4 4"
                className="text-stone-200 dark:text-stone-800"
                strokeWidth="1"
              />
              <text
                x={paddingX - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="text-[10px] fill-stone-400 dark:fill-stone-500 font-medium"
              >
                {tick.val >= 1000000
                  ? `${(tick.val / 1000000).toFixed(1)}jt`
                  : tick.val >= 1000
                  ? `${Math.round(tick.val / 1000)}rb`
                  : '0'}
              </text>
            </g>
          ))}

          {/* Gradient Filled Area */}
          {areaPath && (
            <path
              d={areaPath}
              fill="url(#revenueGradient)"
            />
          )}

          {/* Smooth Emerald Line */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#059669"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data Points and Hitboxes */}
          {data.map((point, index) => {
            const cx = getX(index);
            const cy = getYRevenue(point.revenue);
            const isHovered = hoveredIndex === index;

            return (
              <g key={point.date}>
                {/* Active hover crosshair line */}
                {isHovered && (
                  <line
                    x1={cx}
                    y1={paddingTop}
                    x2={cx}
                    y2={paddingTop + chartHeight}
                    stroke="#059669"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    className="opacity-70"
                  />
                )}

                {/* Point dot */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 6.5 : 3.5}
                  fill={isHovered ? '#059669' : '#ffffff'}
                  stroke="#059669"
                  strokeWidth={isHovered ? 3 : 2}
                  filter={isHovered ? 'url(#glow)' : undefined}
                  className="transition-all duration-150"
                />

                {/* X-axis Label */}
                <text
                  x={cx}
                  y={height - 12}
                  textAnchor="middle"
                  className={`text-[11px] font-semibold transition-colors ${
                    isHovered
                      ? 'fill-emerald-700 dark:fill-emerald-400 font-bold'
                      : 'fill-stone-400 dark:fill-stone-500'
                  }`}
                >
                  {point.label}
                </text>

                {/* Invisible wide mouse target for smooth hover */}
                <rect
                  x={cx - chartWidth / (data.length * 2)}
                  y={paddingTop}
                  width={chartWidth / data.length}
                  height={chartHeight + paddingBottom}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="cursor-pointer"
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip HTML Overlay */}
        {activePoint && hoveredIndex !== null && (
          <div
            className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3 px-3.5 py-2.5 bg-stone-900/95 dark:bg-stone-800/95 text-white rounded-2xl shadow-xl border border-stone-700 backdrop-blur-xs text-xs space-y-1 animate-fade-in"
            style={{
              left: `${(getX(hoveredIndex) / width) * 100}%`,
              top: `${(getYRevenue(activePoint.revenue) / height) * 100}%`,
            }}
          >
            <div className="font-extrabold text-stone-300 text-[11px] border-b border-stone-700 pb-1 flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-emerald-400" />
              <span>{activePoint.label}</span>
            </div>
            <div className="text-emerald-400 font-black text-sm num-tabular">
              {formatRupiah(activePoint.revenue)}
            </div>
            <div className="text-stone-400 text-[10px] flex items-center gap-1">
              <ShoppingBag className="w-3 h-3 text-sky-400" />
              <span>{activePoint.orderCount} pesanan selesai</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-stone-400 pt-1 border-t border-stone-100 dark:border-stone-800">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" />
            <span className="font-medium text-stone-600 dark:text-stone-300">Pendapatan Bersih</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-500 inline-block" />
            <span className="font-medium text-stone-600 dark:text-stone-300">Volume Pesanan</span>
          </div>
        </div>
        <span className="text-[11px] text-stone-400 hidden sm:inline">
          Hanya menghitung transaksi berstatus lunas simulasi (paid_simulated)
        </span>
      </div>
    </div>
  );
};
