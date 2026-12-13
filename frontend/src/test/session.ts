import { authApi, eventsApi } from '../api/endpoints';
import type { AppEvent, User } from '../api/types';
import { regularUser } from './fixtures';

/** Pretends a user is already logged in (stored token + /auth/me reply). Needs vi.mock('../api/endpoints'). */
export function logInAs(user: User = regularUser) {
  localStorage.setItem('tickethive.token', 'stored-jwt');
  vi.mocked(authApi.me).mockResolvedValue({ user });
}

/** Makes the events page load the given events. */
export function stubEvents(events: AppEvent[] = []) {
  vi.mocked(eventsApi.list).mockResolvedValue({ events });
}
