import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, type RegisterInput } from '../api/endpoints';
import type { User } from '../api/types';

const TOKEN_KEY = 'tickethive.token';

interface AuthState {
  user: User | null;
  token: string | null;
  /** True while a stored token is being checked with the server on page load. */
  restoring: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

/** Holds who is logged in and their token, and shares them with every page. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [restoring, setRestoring] = useState(() => token !== null);

  // On first load, ask the server who the stored token belongs to.
  useEffect(() => {
    if (!token || user) return;
    let cancelled = false;
    authApi
      .me(token)
      .then((result) => {
        if (!cancelled) setUser(result.user);
      })
      .catch(() => {
        if (!cancelled) logout();
      })
      .finally(() => {
        if (!cancelled) setRestoring(false);
      });
    return () => {
      cancelled = true;
    };
    // Only on mount: later logins set the user directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, restoring, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
