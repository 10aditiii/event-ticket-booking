import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, type RegisterInput } from '../api/endpoints';
import { onUnauthorized } from '../api/client';
import type { User } from '../api/types';
import { tokenStorage } from './tokenStorage';

interface AuthState {
  user: User | null;
  token: string | null;
  /** True while a stored token is being checked with the server on page load. */
  restoring: boolean;
  /** True after the user was logged out because their token stopped working. */
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

/** Holds who is logged in and their token, and shares them with every page. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => tokenStorage.read());
  const [restoring, setRestoring] = useState(() => token !== null);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Any request rejected with 401 means the token no longer works.
  // onUnauthorized returns its unsubscribe function, which React calls on unmount.
  useEffect(() => onUnauthorized(expireSession), []);

  // On first load only, ask the server who the stored token belongs to.
  // (Later logins set the user directly, so this effect has no dependencies.)
  useEffect(() => {
    if (!token) return;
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
  }, []);

  async function login(email: string, password: string) {
    const result = await authApi.login(email, password);
    tokenStorage.save(result.token);
    setToken(result.token);
    setUser(result.user);
    setSessionExpired(false);
  }

  async function register(input: RegisterInput) {
    await authApi.register(input);
    await login(input.email, input.password);
  }

  function logout() {
    tokenStorage.clear();
    setToken(null);
    setUser(null);
  }

  /** Logs out because the token stopped working, so the login page can explain why. */
  function expireSession() {
    logout();
    setSessionExpired(true);
  }

  return (
    <AuthContext.Provider value={{ user, token, restoring, sessionExpired, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
