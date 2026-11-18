import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Wheat, 
  Droplet, 
  Egg, 
  Utensils, 
  Coffee, 
  Package, 
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import { Category } from '../../types';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Wheat,
  Droplet,
  Egg,
  Utensils,
  Coffee,
  Package,
  Sparkles,
};

interface CategoryCardProps {
  category: Category;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
  const IconComponent = iconMap[category.iconName] || ShoppingBag;

  return (
    <Link
      to={`/kategori/${category.slug}`}
      className="group bg-white dark:bg-[#15201d] rounded-2xl p-4 border border-stone-200/90 dark:border-stone-800 shadow-xs hover:border-emerald-500/80 hover:shadow-md wp-card-interactive wp-theme-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/80 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0c1211] text-center flex flex-col items-center justify-center gap-2.5"
    >
      <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center group-hover:bg-emerald-700 group-hover:text-white group-hover:scale-105 transition-[background-color,color,transform] duration-200 ease-out">
        <IconComponent className="w-6 h-6" />
      </div>
      <div>
        <h4 className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors duration-150">
          {category.name}
        </h4>
        <span className="text-[11px] text-stone-500 dark:text-stone-400">
          {category.productCount || 20}+ Produk
        </span>
      </div>
    </Link>
  );
};
