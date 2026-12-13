import type { EventInput } from '../api/endpoints';
import type { EventCategory } from '../api/types';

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
