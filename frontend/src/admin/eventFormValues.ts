import type { EventInput, EventUpdate } from '../api/endpoints';
import type { AppEvent, EventCategory } from '../api/types';

/** What the admin form holds: strings, exactly as typed into the inputs. */
export const emptyEventForm = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  startsAt: '',
  price: '',
  seatsAvailable: '',
};
export type EventFormValues = typeof emptyEventForm;

/** Converts the form into the API body. */
export function toEventInput(form: EventFormValues): EventInput {
  return {
    code: form.code.trim(),
    name: form.name.trim(),
    venue: form.venue.trim(),
    category: form.category as EventCategory,
    // A datetime-local value ("2030-06-01T19:30") has no time zone, so it is read as local time.
    startsAt: new Date(form.startsAt).toISOString(),
    price: Number(form.price),
    seatsAvailable: Number(form.seatsAvailable),
  };
}

/** ISO time → the "YYYY-MM-DDTHH:mm" local value a datetime-local input expects. */
export function toLocalInputValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Fills the form from an existing event, for editing. */
export function toFormValues(event: AppEvent): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toLocalInputValue(event.startsAt),
    price: String(event.price),
    seatsAvailable: String(event.seatsAvailable),
  };
}

/** Edits never send seats: those only change through "Add seats". */
export function toEventUpdate({ seatsAvailable: _seats, ...changes }: EventInput): EventUpdate {
  return changes;
}
