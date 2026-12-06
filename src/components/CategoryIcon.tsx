import {
  Utensils,
  ShoppingBasket,
  Bus,
  ReceiptText,
  ShoppingBag,
  HeartPulse,
  Film,
  HandHeart,
  Tag,
} from 'lucide-react';
import { ExpenseCategory } from '../types/finance';

interface CategoryIconProps {
  category: ExpenseCategory;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case 'food':
      return <Utensils className={className} />;
    case 'groceries':
      return <ShoppingBasket className={className} />;
    case 'transport':
      return <Bus className={className} />;
    case 'bills':
      return <ReceiptText className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'health':
      return <HeartPulse className={className} />;
    case 'leisure':
      return <Film className={className} />;
    case 'charity':
      return <HandHeart className={className} />;
    case 'other':
    default:
      return <Tag className={className} />;
  }
}
