import { CategoryIconKey, TimeCategory } from '../types/finance';
import { RenderCategoryIcon } from './CategoryIcon';

const TIME_FALLBACK_ICON: Record<string, CategoryIconKey> = {
  work: 'work',
  family: 'family',
  health: 'fitness',
  learning: 'learning',
  prayer: 'prayer',
  chores: 'chores',
  rest: 'rest',
  leisure: 'leisure',
};

interface TimeCategoryIconProps {
  category: TimeCategory;
  icon?: CategoryIconKey;
  className?: string;
}

export function TimeCategoryIcon({
  category,
  icon,
  className = 'w-4 h-4',
}: TimeCategoryIconProps) {
  const key = icon || TIME_FALLBACK_ICON[category] || 'work';
  return <RenderCategoryIcon iconKey={key} className={className} />;
}
