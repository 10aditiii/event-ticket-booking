import type { EventFilters } from '../api/endpoints';

/** What the search form holds: everything is a string, as in the inputs themselves. */
export const emptySearchForm = {
  name: '',
  venue: '',
  category: '',
  fromDate: '',
  toDate: '',
  minPrice: '',
  maxPrice: '',
};
export type SearchForm = typeof emptySearchForm;

/** Splits "2030-06-01" into numbers. new Date("2030-06-01") would mean midnight UTC, not local. */
function dateParts(date: string): [number, number, number] {
  const [year, month, day] = date.split('-').map(Number);
  return [year, month - 1, day];
}

/** The first moment of that day in the user's own time zone, as UTC ISO. */
export function startOfLocalDay(date: string): string {
  return new Date(...dateParts(date)).toISOString();
}

/** The last moment of that day in the user's own time zone, as UTC ISO. */
export function endOfLocalDay(date: string): string {
  return new Date(...dateParts(date), 23, 59, 59, 999).toISOString();
}

/** Turns the form into API filters, leaving out anything not filled in. */
export function toEventFilters(form: SearchForm): EventFilters {
  const filters: EventFilters = {
    name: form.name.trim(),
    venue: form.venue.trim(),
    category: form.category,
    from: form.fromDate && startOfLocalDay(form.fromDate),
    to: form.toDate && endOfLocalDay(form.toDate),
    minPrice: form.minPrice,
    maxPrice: form.maxPrice,
  };
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) as EventFilters;
}
