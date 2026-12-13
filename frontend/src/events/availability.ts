import type { AppEvent } from '../api/types';
import { hasStarted } from '../shared/time';

export interface Availability {
  canBook: boolean;
  /** Text for the Book button. */
  buttonLabel: string;
  /** Short status under the price. */
  statusText: string;
  tone: 'normal' | 'low' | 'unavailable';
}

/** Whether an event can be booked right now, and how the card should say so. */
export function availability(event: AppEvent, now: Date = new Date()): Availability {
  if (hasStarted(event, now)) {
    return { canBook: false, buttonLabel: 'Started', statusText: 'Already started', tone: 'unavailable' };
  }
  if (event.seatsAvailable === 0) {
    return { canBook: false, buttonLabel: 'Sold out', statusText: 'Sold out', tone: 'unavailable' };
  }
  return {
    canBook: true,
    buttonLabel: 'Book',
    statusText: `${event.seatsAvailable} seats left`,
    tone: event.seatsAvailable <= 10 ? 'low' : 'normal',
  };
}
