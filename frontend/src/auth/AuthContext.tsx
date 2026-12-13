import { createContext, useContext, useState, type ReactNode } from 'react';
import { authApi, type RegisterInput } from '../api/endpoints';
import type { User } from '../api/types';

const TOKEN_KEY = 'tickethive.token';

interface AuthState {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/** Holds who is logged in and their token, and shares them with every page. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));

  async function login(email: string, password: string) {
    const result = await authApi.login(email, password);
    localStorage.setItem(TOKEN_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
  }

  async function register(input: RegisterInput) {
    await authApi.register(input);
    await login(input.email, input.password);
  }

  return <AuthContext.Provider value={{ user, token, login, register }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
