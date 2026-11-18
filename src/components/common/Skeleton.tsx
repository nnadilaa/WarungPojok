import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => {
  return <div aria-hidden="true" className={`wp-skeleton rounded-lg ${className}`} />;
};

export const ProductCardSkeleton: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="bg-white dark:bg-[#15201d] rounded-2xl border border-stone-200/90 dark:border-stone-800/90 overflow-hidden shadow-xs flex flex-col justify-between"
    >
      <div>
        <Skeleton className="aspect-4/3 w-full rounded-none" />
        <div className="p-3.5 sm:p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-10" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-5 w-3/4 rounded-md" />
        </div>
      </div>
      <div className="p-3.5 sm:p-4 pt-0 space-y-3">
        <div className="flex items-end justify-between">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-3 w-12" />
        </div>
        <Skeleton className="h-8 w-full rounded-xl" />
      </div>
    </div>
  );
};

export const ProductDetailSkeleton: React.FC = () => {
  return (
    <div aria-label="Memuat detail produk" className="space-y-8 pb-16">
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-32" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <Skeleton className="aspect-square w-full rounded-3xl" />
        </div>
        <div className="lg:col-span-7 bg-white dark:bg-[#15201d] rounded-3xl p-6 sm:p-8 border border-stone-200/90 dark:border-stone-800 space-y-5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <div className="space-y-2.5 pt-2">
            <Skeleton className="h-14 w-full rounded-2xl" />
            <Skeleton className="h-14 w-full rounded-2xl" />
          </div>
          <div className="flex gap-3 pt-2">
            <Skeleton className="h-11 w-32 rounded-xl" />
            <Skeleton className="h-11 flex-1 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
};

export const TableRowSkeleton: React.FC<{ columns?: number; rows?: number }> = ({
  columns = 6,
  rows = 5,
}) => {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <tr key={rowIndex} aria-hidden="true">
          {Array.from({ length: columns }).map((__, colIndex) => (
            <td key={colIndex} className="py-3.5 px-4">
              <Skeleton className={`h-4 ${colIndex === 0 ? 'w-24' : 'w-full max-w-[120px]'}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
};
