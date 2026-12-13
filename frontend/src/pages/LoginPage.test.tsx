import { screen } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { regularUser } from '../test/fixtures';
import { authApi } from '../api/endpoints';
import { stubEvents } from '../test/session';
import { ApiError } from '../api/client';

vi.mock('../api/endpoints');

beforeEach(() => {
  localStorage.clear();
  stubEvents();
});

describe('Login page', () => {
  it('logs the user in, remembers the token and goes to the events page', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ token: 'jwt-123', user: regularUser });
    const { user } = renderApp('/login');

    await user.type(screen.getByLabelText(/email/i), 'test.user@example.com');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(authApi.login).toHaveBeenCalledWith('test.user@example.com', 'secret123');
    expect(localStorage.getItem('tickethive.token')).toBe('jwt-123');
  });

  it("shows the server's error message when login fails", async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(401, 'Invalid email or password'));
    const { user } = renderApp('/login');

    await user.type(screen.getByLabelText(/email/i), 'test.user@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(localStorage.getItem('tickethive.token')).toBeNull();
  });

  it('links to the registration page', () => {
    renderApp('/login');

    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute(
      'href',
      '/register',
    );
  });
});
