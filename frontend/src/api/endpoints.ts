import { apiRequest } from './client';
import type { LoginResponse, User } from './types';

/**
 * One function per backend endpoint. Pages call these instead of apiRequest
 * directly, which keeps URLs in one place and makes pages easy to test
 * (tests replace this whole module with vi.mock).
 */
export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } }),
};

export type { User };
