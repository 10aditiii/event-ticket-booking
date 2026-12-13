import { screen, within } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { adminUser, regularUser } from '../test/fixtures';
import { authApi } from '../api/endpoints';
import { ApiError } from '../api/client';

vi.mock('../api/endpoints');

beforeEach(() => {
  localStorage.clear();
});

function logInAs(user = regularUser) {
  localStorage.setItem('tickethive.token', 'stored-jwt');
  vi.mocked(authApi.me).mockResolvedValue({ user });
}

describe('Session handling', () => {
  it('sends visitors who are not logged in to the login page', async () => {
    renderApp('/events');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('restores the session from a stored token and shows who is logged in', async () => {
    logInAs(regularUser);
    renderApp('/events');

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(authApi.me).toHaveBeenCalledWith('stored-jwt');
    expect(screen.getByRole('navigation')).toHaveTextContent('Test User');
  });

  it('forgets an expired or invalid token and asks the user to log in again', async () => {
    localStorage.setItem('tickethive.token', 'expired-jwt');
    vi.mocked(authApi.me).mockRejectedValue(new ApiError(401, 'Invalid or expired token'));
    renderApp('/events');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(localStorage.getItem('tickethive.token')).toBeNull();
  });

  it('logs out: forgets the token and returns to the login page', async () => {
    logInAs(regularUser);
    const { user } = renderApp('/events');

    await user.click(await screen.findByRole('button', { name: /log out/i }));

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(localStorage.getItem('tickethive.token')).toBeNull();
  });

  it('shows the Admin link only to admins', async () => {
    logInAs(adminUser);
    renderApp('/events');
    const nav = await screen.findByRole('navigation');

    expect(await within(nav).findByRole('link', { name: /admin/i })).toHaveAttribute('href', '/admin');
  });

  it('hides the Admin link from regular users and keeps them out of the admin page', async () => {
    logInAs(regularUser);
    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(within(screen.getByRole('navigation')).queryByRole('link', { name: /admin/i })).toBeNull();
  });

  it('lets admins open the admin page', async () => {
    logInAs(adminUser);
    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
  });
});
