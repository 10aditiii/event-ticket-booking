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

  it('asks for confirmation in a dialog before deleting', async () => {
    vi.mocked(eventsApi.remove).mockResolvedValue(undefined);
    const { user } = renderApp('/admin');

    await clickInRow(user, /delete/i);
    const dialog = screen.getByRole('dialog', { name: /delete rock night\?/i });
    expect(dialog).toHaveTextContent(/bookings for this event will be deleted too/i);
    await user.click(within(dialog).getByRole('button', { name: /delete event/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Deleted Rock Night');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(eventsApi.remove).toHaveBeenCalledWith('stored-jwt', rockNight.id);
    expect(eventsApi.list).toHaveBeenCalledTimes(2);
  });

  it('does not delete when the admin keeps the event', async () => {
    const { user } = renderApp('/admin');

    await clickInRow(user, /delete/i);
    await user.click(screen.getByRole('button', { name: /keep event/i }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(eventsApi.remove).not.toHaveBeenCalled();
  });

  it('adds seats through a dialog', async () => {
    vi.mocked(eventsApi.addSeats).mockResolvedValue({ event: { ...rockNight, seatsAvailable: 150 } });
    const { user } = renderApp('/admin');

    await clickInRow(user, /add seats/i);
    const dialog = screen.getByRole('dialog', { name: /add seats to rock night/i });
    expect(dialog).toHaveTextContent('120 seats available now');
    const seats = within(dialog).getByLabelText(/seats to add/i);
    expect(seats).toHaveFocus();
    await user.clear(seats);
    await user.type(seats, '30');
    await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Added 30 seats to Rock Night');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(eventsApi.addSeats).toHaveBeenCalledWith('stored-jwt', rockNight.id, 30);
  });

  it('keeps the add-seats dialog open and shows why it was rejected', async () => {
    vi.mocked(eventsApi.addSeats).mockRejectedValue(new ApiError(409, 'Event has already started'));
    const { user } = renderApp('/admin');

    await clickInRow(user, /add seats/i);
    const dialog = screen.getByRole('dialog', { name: /add seats to rock night/i });
    await user.clear(within(dialog).getByLabelText(/seats to add/i));
    await user.type(within(dialog).getByLabelText(/seats to add/i), '5');
    await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Event has already started');
  });

  it('closes a dialog with the Escape key', async () => {
    const { user } = renderApp('/admin');

    await clickInRow(user, /add seats/i);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(eventsApi.addSeats).not.toHaveBeenCalled();
  });
});
