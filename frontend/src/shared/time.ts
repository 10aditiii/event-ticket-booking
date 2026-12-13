/**
 * True once an event's start time has been reached (same rule as the backend's
 * hasStarted). The backend still enforces it; the UI uses it to disable buttons.
 */
export function hasStarted(event: { startsAt: string }, now: Date = new Date()): boolean {
  return new Date(event.startsAt) <= now;
}
