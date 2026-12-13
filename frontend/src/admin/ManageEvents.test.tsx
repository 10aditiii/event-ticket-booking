import { screen, within } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { adminUser, rockNight } from '../test/fixtures';
import { logInAs, stubEvents } from '../test/session';
import { eventsApi } from '../api/endpoints';
import { ApiError } from '../api/client';

vi.mock('../api/endpoints');

beforeEach(() => {
  localStorage.clear();
  logInAs(adminUser);
  stubEvents([rockNight]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function clickInRow(user: ReturnType<typeof renderApp>['user'], button: RegExp) {
  const row = await screen.findByRole('row', { name: /rock night/i });
  await user.click(within(row).getByRole('button', { name: button }));
}

/** The value a datetime-local input shows for an ISO time, in local time. */
function localInputValue(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

describe('Admin: edit, delete and add seats', () => {
  it('opens the event in an edit form, without the seats field', async () => {
    const { user } = renderApp('/admin');

    await clickInRow(user, /edit/i);

    const form = screen.getByRole('form', { name: /edit event/i });
    expect(within(form).getByLabelText(/code/i)).toHaveValue('ROCK-NIGHT');
    expect(within(form).getByLabelText(/^name/i)).toHaveValue('Rock Night');
    expect(within(form).getByLabelText(/starts at/i)).toHaveValue(localInputValue(rockNight.startsAt));
    expect(within(form).getByLabelText(/price/i)).toHaveValue(1499);
    expect(within(form).queryByLabelText(/seats/i)).toBeNull();
  });

  it('saves the changes and goes back to the new-event form', async () => {
    vi.mocked(eventsApi.update).mockResolvedValue({ event: { ...rockNight, name: 'Rock Night II' } });
    const { user } = renderApp('/admin');
    await clickInRow(user, /edit/i);
    const form = screen.getByRole('form', { name: /edit event/i });

    await user.clear(within(form).getByLabelText(/^name/i));
    await user.type(within(form).getByLabelText(/^name/i), 'Rock Night II');
    await user.click(within(form).getByRole('button', { name: /save changes/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Updated Rock Night II');
    expect(eventsApi.update).toHaveBeenCalledWith('stored-jwt', rockNight.id, {
      code: 'ROCK-NIGHT',
      name: 'Rock Night II',
      venue: 'Arena Mumbai',
      category: 'concert',
      startsAt: rockNight.startsAt,
      price: 1499,
    });
    expect(screen.getByRole('form', { name: /new event/i })).toBeInTheDocument();
  });

  it('can stop editing without saving', async () => {
    const { user } = renderApp('/admin');
    await clickInRow(user, /edit/i);

    await user.click(screen.getByRole('button', { name: /cancel edit/i }));

    expect(screen.getByRole('form', { name: /new event/i })).toBeInTheDocument();
    expect(eventsApi.update).not.toHaveBeenCalled();
  });

  it('deletes an event after the admin confirms', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.mocked(eventsApi.remove).mockResolvedValue(undefined);
    const { user } = renderApp('/admin');

    await clickInRow(user, /delete/i);

    expect(await screen.findByRole('status')).toHaveTextContent('Deleted Rock Night');
    expect(eventsApi.remove).toHaveBeenCalledWith('stored-jwt', rockNight.id);
    expect(eventsApi.list).toHaveBeenCalledTimes(2);
  });

  it('does not delete when the admin changes their mind', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { user } = renderApp('/admin');

    await clickInRow(user, /delete/i);

    expect(eventsApi.remove).not.toHaveBeenCalled();
  });

  it('adds seats to an event', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue('30');
    vi.mocked(eventsApi.addSeats).mockResolvedValue({ event: { ...rockNight, seatsAvailable: 150 } });
    const { user } = renderApp('/admin');

    await clickInRow(user, /add seats/i);

    expect(await screen.findByRole('status')).toHaveTextContent('Added 30 seats to Rock Night');
    expect(eventsApi.addSeats).toHaveBeenCalledWith('stored-jwt', rockNight.id, 30);
  });

  it('shows the error when adding seats is rejected', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue('0');
    vi.mocked(eventsApi.addSeats).mockRejectedValue(
      new ApiError(400, 'Validation failed', [{ field: 'seats', message: 'Seats must be at least 1' }]),
    );
    const { user } = renderApp('/admin');

    await clickInRow(user, /add seats/i);

    expect(await screen.findByRole('alert')).toHaveTextContent('Seats must be at least 1');
  });
});
