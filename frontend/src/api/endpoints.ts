import { apiRequest } from './client';
import type { AppEvent, Booking, EventCategory, LoginResponse, MyBooking, User } from './types';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/**
 * One function per backend endpoint. Pages call these instead of apiRequest
 * directly, which keeps URLs in one place and makes pages easy to test
 * (tests replace this whole module with vi.mock).
 */
export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } }),
  register: (input: RegisterInput) =>
    apiRequest<{ user: User }>('/auth/register', { method: 'POST', body: input }),
  me: (token: string) => apiRequest<{ user: User }>('/auth/me', { token }),
};

/** Search filters exactly as the backend's GET /events/search query string expects them. */
export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

/** The body for creating an event (POST /events). */
export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

/** The body for editing an event (PUT /events/:id). Seats change only through addSeats. */
export type EventUpdate = Omit<EventInput, 'seatsAvailable'>;

export const eventsApi = {
  list: (token: string) => apiRequest<{ events: AppEvent[] }>('/events', { token }),
  search: (token: string, filters: EventFilters) =>
    apiRequest<{ events: AppEvent[] }>(`/events/search?${new URLSearchParams({ ...filters })}`, { token }),
  create: (token: string, input: EventInput) =>
    apiRequest<{ event: AppEvent }>('/events', { method: 'POST', token, body: input }),
  update: (token: string, eventId: number, changes: EventUpdate) =>
    apiRequest<{ event: AppEvent }>(`/events/${eventId}`, { method: 'PUT', token, body: changes }),
  remove: (token: string, eventId: number) =>
    apiRequest<void>(`/events/${eventId}`, { method: 'DELETE', token }),
  addSeats: (token: string, eventId: number, seats: number) =>
    apiRequest<{ event: AppEvent }>(`/events/${eventId}/add-seats`, { method: 'POST', token, body: { seats } }),
};

export const bookingsApi = {
  book: (token: string, eventId: number, tickets: number) =>
    apiRequest<{ booking: Booking }>(`/events/${eventId}/book`, { method: 'POST', token, body: { tickets } }),
  mine: (token: string) => apiRequest<{ bookings: MyBooking[] }>('/bookings/me', { token }),
  cancel: (token: string, bookingId: number) =>
    apiRequest<{ booking: Booking }>(`/bookings/${bookingId}/cancel`, { method: 'POST', token }),
};
