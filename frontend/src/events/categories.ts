import { EVENT_CATEGORIES, type EventCategory } from '../api/types';

export const categoryStyles: Record<EventCategory, { label: string; emoji: string; badge: string; banner: string }> = {
  concert: { label: 'Concert', emoji: '🎸', badge: 'bg-pink-100 text-pink-700', banner: 'from-pink-500 to-rose-500' },
  conference: { label: 'Conference', emoji: '💡', badge: 'bg-sky-100 text-sky-700', banner: 'from-sky-500 to-indigo-500' },
  sports: { label: 'Sports', emoji: '🏆', badge: 'bg-emerald-100 text-emerald-700', banner: 'from-emerald-500 to-teal-500' },
  theatre: { label: 'Theatre', emoji: '🎭', badge: 'bg-amber-100 text-amber-800', banner: 'from-amber-500 to-orange-500' },
};

export const categoryOptions = EVENT_CATEGORIES.map((value) => ({ value, label: categoryStyles[value].label }));
