import type { MoodKey } from '../types';

export interface MoodAccent {
  hex: string;
  dotClass: string;
  badgeClass: string;
}

export const MOOD_ACCENTS: Record<MoodKey, MoodAccent> = {
  'for-you': {
    hex: '#E11D48',
    dotClass: 'bg-[#E11D48]',
    badgeClass: 'text-[#BE123C] dark:text-[#FB7185] bg-[#E11D48]/12',
  },
  motivated: {
    hex: '#F59E0B',
    dotClass: 'bg-amber-500',
    badgeClass: 'text-amber-700 dark:text-amber-300 bg-amber-500/12',
  },
  heartbroken: {
    hex: '#60A5FA',
    dotClass: 'bg-sky-400',
    badgeClass: 'text-sky-700 dark:text-sky-300 bg-sky-500/12',
  },
  villain: {
    hex: '#F43F5E',
    dotClass: 'bg-rose-500',
    badgeClass: 'text-rose-700 dark:text-rose-300 bg-rose-500/12',
  },
  cozy: {
    hex: '#34D399',
    dotClass: 'bg-emerald-400',
    badgeClass: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/12',
  },
  petty: {
    hex: '#A855F7',
    dotClass: 'bg-purple-500',
    badgeClass: 'text-purple-700 dark:text-purple-300 bg-purple-500/12',
  },
};
