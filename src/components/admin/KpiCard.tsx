import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export type KpiColorTheme = 'emerald' | 'sky' | 'purple' | 'amber' | 'rose' | 'teal';

interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  growth?: number; // percentage growth vs previous period
  icon: React.ComponentType<{ className?: string }>;
  colorTheme?: KpiColorTheme;
  sparklinePoints?: number[];
  highlight?: boolean;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  growth,
  icon: Icon,
  colorTheme = 'emerald',
  sparklinePoints = [10, 25, 18, 32, 28, 45, 52],
  highlight = false,
}) => {
  const themeStyles: Record<KpiColorTheme, {
    iconBg: string;
    iconColor: string;
    badgeBg: string;
    badgeText: string;
    strokeColor: string;
    cardBorder: string;
    accentBg?: string;
  }> = {
    emerald: {
      iconBg: 'bg-emerald-100 dark:bg-emerald-950/70',
      iconColor: 'text-emerald-700 dark:text-emerald-400',
      badgeBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      badgeText: 'text-emerald-700 dark:text-emerald-300',
      strokeColor: '#059669',
      cardBorder: highlight ? 'border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-200 dark:ring-emerald-900/50' : 'border-stone-200/90 dark:border-stone-800',
      accentBg: highlight ? 'bg-gradient-to-br from-white via-white to-emerald-50/30 dark:from-[#15201d] dark:via-[#15201d] dark:to-emerald-950/20' : undefined,
    },
    sky: {
      iconBg: 'bg-sky-100 dark:bg-sky-950/70',
      iconColor: 'text-sky-700 dark:text-sky-400',
      badgeBg: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
      badgeText: 'text-sky-700 dark:text-sky-300',
      strokeColor: '#0284c7',
      cardBorder: 'border-stone-200/90 dark:border-stone-800',
    },
    purple: {
      iconBg: 'bg-purple-100 dark:bg-purple-950/70',
      iconColor: 'text-purple-700 dark:text-purple-400',
      badgeBg: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
      badgeText: 'text-purple-700 dark:text-purple-300',
      strokeColor: '#8b5cf6',
      cardBorder: 'border-stone-200/90 dark:border-stone-800',
    },
    amber: {
      iconBg: 'bg-amber-100 dark:bg-amber-950/70',
      iconColor: 'text-amber-700 dark:text-amber-400',
      badgeBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      badgeText: 'text-amber-700 dark:text-amber-300',
      strokeColor: '#f59e0b',
      cardBorder: 'border-stone-200/90 dark:border-stone-800',
    },
    rose: {
      iconBg: 'bg-rose-100 dark:bg-rose-950/70',
      iconColor: 'text-rose-700 dark:text-rose-400',
      badgeBg: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      badgeText: 'text-rose-700 dark:text-rose-300',
      strokeColor: '#f43f5e',
      cardBorder: 'border-stone-200/90 dark:border-stone-800',
    },
    teal: {
      iconBg: 'bg-teal-100 dark:bg-teal-950/70',
      iconColor: 'text-teal-700 dark:text-teal-400',
      badgeBg: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
      badgeText: 'text-teal-700 dark:text-teal-300',
      strokeColor: '#14b8a6',
      cardBorder: highlight ? 'border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-200 dark:ring-emerald-900/50' : 'border-stone-200/90 dark:border-stone-800',
      accentBg: highlight ? 'bg-gradient-to-br from-white via-white to-emerald-50/30 dark:from-[#15201d] dark:via-[#15201d] dark:to-emerald-950/20' : undefined,
    },
  };

  const style = themeStyles[colorTheme];

  // Generate SVG path for sparkline
  const min = Math.min(...sparklinePoints);
  const max = Math.max(...sparklinePoints);
  const range = max - min || 1;
  const width = 80;
  const height = 28;

  const points = sparklinePoints.map((val, idx) => {
    const x = (idx / (sparklinePoints.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div 
      className={`relative rounded-3xl p-5 sm:p-5.5 border ${style.cardBorder} ${
        style.accentBg || 'bg-white dark:bg-[#15201d]'
      } shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between min-h-[148px] min-w-0 w-full group`}
    >
      {/* Top Header: Title and Accent Icon */}
      <div className="flex items-start justify-between gap-2.5 mb-2 min-w-0">
        <h4 
          className="text-xs font-bold text-stone-600 dark:text-stone-300 leading-tight min-w-0 truncate" 
          title={title}
        >
          {title}
        </h4>
        <div className={`w-9 h-9 rounded-2xl ${style.iconBg} ${style.iconColor} flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      {/* Main Metric Value: Fluid responsive sizing, never clipped, never causes layout overflow */}
      <div className="my-1 min-w-0">
        <div 
          className="text-lg sm:text-xl lg:text-2xl 2xl:text-[26px] font-black text-stone-900 dark:text-stone-100 tracking-tight num-tabular leading-tight truncate"
          title={value}
        >
          {value}
        </div>
      </div>

      {/* Footer info: Growth percentage + sparkline */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100/80 dark:border-stone-800/60 mt-1 min-w-0">
        {growth !== undefined ? (
          <div className="flex items-center gap-1.5 text-xs font-bold shrink-0 min-w-0">
            {growth > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span>+{growth.toFixed(1)}%</span>
              </span>
            ) : growth < 0 ? (
              <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
                <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                <span>{growth.toFixed(1)}%</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-stone-400">
                <Minus className="w-3.5 h-3.5 shrink-0" />
                <span>0.0%</span>
              </span>
            )}
            <span className="text-[10px] text-stone-400 dark:text-stone-500 font-normal truncate">
              vs lalu
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-stone-400 dark:text-stone-500 font-medium truncate" title={subtitle}>
            {subtitle || 'Aktual database'}
          </span>
        )}

        {/* Sparkline Graphic */}
        <div className="shrink-0 w-16 sm:w-20 h-6 opacity-75 group-hover:opacity-100 transition-opacity">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
            <polyline
              fill="none"
              stroke={style.strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
          </svg>
        </div>
      </div>
    </div>
  );
};
