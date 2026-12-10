import {
  Briefcase,
  Users,
  HeartPulse,
  BookOpen,
  SunMedium,
  Home,
  Moon,
  Tv,
} from 'lucide-react';
import { TimeCategory } from '../types/finance';

interface TimeCategoryIconProps {
  category: TimeCategory;
  className?: string;
}

export function TimeCategoryIcon({
  category,
  className = 'w-4 h-4',
}: TimeCategoryIconProps) {
  switch (category) {
    case 'work':
      return <Briefcase className={className} />;
    case 'family':
      return <Users className={className} />;
    case 'health':
      return <HeartPulse className={className} />;
    case 'learning':
      return <BookOpen className={className} />;
    case 'prayer':
      return <SunMedium className={className} />;
    case 'chores':
      return <Home className={className} />;
    case 'rest':
      return <Moon className={className} />;
    case 'leisure':
    default:
      return <Tv className={className} />;
  }
}
