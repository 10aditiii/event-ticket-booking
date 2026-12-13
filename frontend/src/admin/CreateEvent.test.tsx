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
});

async function fillInEventForm(user: ReturnType<typeof renderApp>['user']) {
  const form = screen.getByRole('form', { name: /new event/i });
  await user.type(within(form).getByLabelText(/code/i), 'ROCK-NIGHT');
  await user.type(within(form).getByLabelText(/^name/i), 'Rock Night');
  await user.type(within(form).getByLabelText(/venue/i), 'Arena Mumbai');
  await user.selectOptions(within(form).getByLabelText(/category/i), 'concert');
  await user.type(within(form).getByLabelText(/starts at/i), '2030-06-01T19:30');
  await user.type(within(form).getByLabelText(/price/i), '1499');
  await user.type(within(form).getByLabelText(/seats/i), '120');
  await user.click(within(form).getByRole('button', { name: /create event/i }));
}

describe('Admin: create event', () => {
  it('lists the upcoming events in a table', async () => {
    stubEvents([rockNight]);
    renderApp('/admin');

    const row = await screen.findByRole('row', { name: /rock night/i });
    expect(row).toHaveTextContent('ROCK-NIGHT');
    expect(row).toHaveTextContent('₹1,499.00');
    expect(row).toHaveTextContent('120');
  });

  it('creates an event from the form, sending the local start time as UTC', async () => {
    stubEvents([]);
    vi.mocked(eventsApi.create).mockResolvedValue({ event: rockNight });
    const { user } = renderApp('/admin');
    await screen.findByRole('heading', { name: /manage events/i });

    await fillInEventForm(user);

    expect(await screen.findByRole('status')).toHaveTextContent('Created Rock Night');
    expect(eventsApi.create).toHaveBeenCalledWith('stored-jwt', {
      code: 'ROCK-NIGHT',
      name: 'Rock Night',
      venue: 'Arena Mumbai',
      category: 'concert',
      startsAt: new Date(2030, 5, 1, 19, 30).toISOString(),
      price: 1499,
      seatsAvailable: 120,
    });
    expect(eventsApi.list).toHaveBeenCalledTimes(2);
    expect(within(screen.getByRole('form', { name: /new event/i })).getByLabelText(/code/i)).toHaveValue('');
  });

  it('shows what the server rejected, e.g. a duplicate code', async () => {
    stubEvents([]);
    vi.mocked(eventsApi.create).mockRejectedValue(new ApiError(409, 'Event code is already in use'));
    const { user } = renderApp('/admin');
    await screen.findByRole('heading', { name: /manage events/i });

    await fillInEventForm(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Event code is already in use');
    expect(within(screen.getByRole('form', { name: /new event/i })).getByLabelText(/code/i)).toHaveValue('ROCK-NIGHT');
  });
});
