import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '../auth/AuthContext';
import { AppRoutes } from '../AppRoutes';

/**
 * Renders the whole app (real routes + auth state) at the given URL, the way a
 * user would see it. The API layer is mocked per test with vi.mock.
 */
export function renderApp(route = '/') {
  const user = userEvent.setup();
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
  return { user, ...view };
}
