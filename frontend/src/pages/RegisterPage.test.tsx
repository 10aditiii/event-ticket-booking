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

async function fillInForm(user: ReturnType<typeof renderApp>['user']) {
  await user.type(screen.getByLabelText(/name/i), 'Test User');
  await user.type(screen.getByLabelText(/email/i), 'test.user@example.com');
  await user.type(screen.getByLabelText(/password/i), 'secret123');
  await user.click(screen.getByRole('button', { name: /create account/i }));
}

describe('Register page', () => {
  it('creates the account, logs the new user in and shows the events page', async () => {
    vi.mocked(authApi.register).mockResolvedValue({ user: regularUser });
    vi.mocked(authApi.login).mockResolvedValue({ token: 'jwt-new', user: regularUser });
    const { user } = renderApp('/register');

    await fillInForm(user);

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(authApi.register).toHaveBeenCalledWith({
      name: 'Test User',
      email: 'test.user@example.com',
      password: 'secret123',
    });
    expect(authApi.login).toHaveBeenCalledWith('test.user@example.com', 'secret123');
    expect(localStorage.getItem('tickethive.token')).toBe('jwt-new');
  });

  it('shows the server error, e.g. when the email is already registered', async () => {
    vi.mocked(authApi.register).mockRejectedValue(new ApiError(409, 'Email is already registered'));
    const { user } = renderApp('/register');

    await fillInForm(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('lists each invalid field returned by the server', async () => {
    vi.mocked(authApi.register).mockRejectedValue(
      new ApiError(400, 'Validation failed', [
        { field: 'password', message: 'Password must be at least 8 characters' },
      ]),
    );
    const { user } = renderApp('/register');

    await fillInForm(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password must be at least 8 characters',
    );
  });

  it('links back to the login page', () => {
    renderApp('/register');

    expect(screen.getByRole('link', { name: /log in/i })).toHaveAttribute('href', '/login');
  });
});
