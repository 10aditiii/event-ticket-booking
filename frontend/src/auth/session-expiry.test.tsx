import { screen } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { regularUser } from '../test/fixtures';

// No vi.mock here: the real endpoints and client run, and only fetch is faked,
// because the 401 has to travel through the real API client to be noticed.

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('tickethive.token', 'soon-to-expire');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('When the session expires while the app is open', () => {
  it('logs the user out and asks them to log in again', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/auth/me'
          ? json(200, { user: regularUser })
          : json(401, { error: 'Invalid or expired token' }),
      ),
    );

    renderApp('/events');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Your session has expired. Please log in again.');
    expect(localStorage.getItem('tickethive.token')).toBeNull();
  });
});
