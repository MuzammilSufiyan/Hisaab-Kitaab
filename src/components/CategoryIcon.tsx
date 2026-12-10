import {
  Utensils,
  Coffee,
  ShoppingBasket,
  Bus,
  Car,
  ReceiptText,
  ShoppingBag,
  HeartPulse,
  Dumbbell,
  Film,
  HandHeart,
  Tag,
  Briefcase,
  Laptop,
  Users,
  BookOpen,
  SunMedium,
  Home,
  Moon,
  Plane,
  Gift,
  Wrench,
  Music,
  Zap,
} from 'lucide-react';
import { CategoryIconKey, ExpenseCategory } from '../types/finance';

interface DynamicIconProps {
  iconKey: CategoryIconKey;
  className?: string;
}

export function RenderCategoryIcon({ iconKey, className = 'w-4 h-4' }: DynamicIconProps) {
  switch (iconKey) {
    case 'utensils':
      return <Utensils className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'groceries':
      return <ShoppingBasket className={className} />;
    case 'transport':
      return <Bus className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'bills':
      return <ReceiptText className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'health':
      return <HeartPulse className={className} />;
    case 'fitness':
      return <Dumbbell className={className} />;
    case 'leisure':
      return <Film className={className} />;
    case 'charity':
      return <HandHeart className={className} />;
    case 'work':
      return <Briefcase className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'family':
      return <Users className={className} />;
    case 'learning':
      return <BookOpen className={className} />;
    case 'prayer':
      return <SunMedium className={className} />;
    case 'chores':
      return <Home className={className} />;
    case 'rest':
      return <Moon className={className} />;
    case 'travel':
      return <Plane className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'tag':
    default:
      return <Tag className={className} />;
  }
}

const EXPENSE_FALLBACK_ICON: Record<string, CategoryIconKey> = {
  food: 'utensils',
  groceries: 'groceries',
  transport: 'transport',
  bills: 'bills',
  shopping: 'shopping',
  health: 'health',
  leisure: 'leisure',
  charity: 'charity',
  other: 'tag',
};

interface CategoryIconProps {
  category: ExpenseCategory;
  icon?: CategoryIconKey;
  className?: string;
}

export function CategoryIcon({
  category,
  icon,
  className = 'w-4 h-4',
}: CategoryIconProps) {
  const key = icon || EXPENSE_FALLBACK_ICON[category] || 'tag';
  return <RenderCategoryIcon iconKey={key} className={className} />;
}
