/** The only place that knows where the login token is kept in the browser. */
const TOKEN_KEY = 'tickethive.token';

export const tokenStorage = {
  read: (): string | null => localStorage.getItem(TOKEN_KEY),
  save: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};
