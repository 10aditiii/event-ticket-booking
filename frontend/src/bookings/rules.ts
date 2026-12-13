import type { MyBooking } from '../api/types';

/**
 * Mirrors the backend rule so we only show a Cancel button that will work.
 * The backend still checks it: this is just for a better UI, not security.
 */
export function canCancel(booking: MyBooking, now: Date = new Date()): boolean {
  return booking.status === 'confirmed' && new Date(booking.event.startsAt) > now;
}
