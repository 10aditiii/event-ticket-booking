import { screen, within } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { logInAs } from '../test/session';
import { bookingsApi } from '../api/endpoints';
import { ApiError } from '../api/client';
import type { MyBooking } from '../api/types';

vi.mock('../api/endpoints');

function booking(overrides: Partial<MyBooking> = {}): MyBooking {
  return {
    id: 10,
    eventId: 1,
    userId: 2,
    tickets: 2,
    totalPrice: 2998,
    status: 'confirmed',
    bookedAt: '2029-12-01T10:00:00.000Z',
    cancelledAt: null,
    event: {
      id: 1,
      code: 'ROCK-NIGHT',
      name: 'Rock Night',
      venue: 'Arena Mumbai',
      category: 'concert',
      startsAt: '2099-06-01T14:00:00.000Z',
    },
    ...overrides,
  };
}

const upcoming = booking();
const cancelled = booking({
  id: 11,
  status: 'cancelled',
  cancelledAt: '2029-12-02T10:00:00.000Z',
  event: { ...upcoming.event, id: 2, name: 'Jazz Evening' },
});
const past = booking({
  id: 12,
  event: { ...upcoming.event, id: 3, name: 'Old Marathon', startsAt: '2020-01-01T05:00:00.000Z' },
});

beforeEach(() => {
  localStorage.clear();
  logInAs();
});

describe('My Bookings page', () => {
  it("lists the user's bookings with tickets, total and status", async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue({ bookings: [upcoming, cancelled] });
    renderApp('/bookings');

    const rock = await screen.findByRole('article', { name: 'Rock Night' });
    expect(rock).toHaveTextContent('2 tickets');
    expect(rock).toHaveTextContent('₹2,998.00');
    expect(rock).toHaveTextContent('Confirmed');
    expect(screen.getByRole('article', { name: 'Jazz Evening' })).toHaveTextContent('Cancelled');
    expect(bookingsApi.mine).toHaveBeenCalledWith('stored-jwt');
  });

  it('offers Cancel only for confirmed bookings whose event has not started', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue({ bookings: [upcoming, cancelled, past] });
    renderApp('/bookings');

    const rock = await screen.findByRole('article', { name: 'Rock Night' });
    expect(within(rock).getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    for (const name of ['Jazz Evening', 'Old Marathon']) {
      expect(within(screen.getByRole('article', { name })).queryByRole('button')).toBeNull();
    }
  });

  it('cancels a booking and shows the updated list', async () => {
    vi.mocked(bookingsApi.mine)
      .mockResolvedValueOnce({ bookings: [upcoming] })
      .mockResolvedValueOnce({ bookings: [{ ...upcoming, status: 'cancelled' }] });
    vi.mocked(bookingsApi.cancel).mockResolvedValue({ booking: { ...upcoming, status: 'cancelled' } });
    const { user } = renderApp('/bookings');

    const rock = await screen.findByRole('article', { name: 'Rock Night' });
    await user.click(within(rock).getByRole('button', { name: /cancel booking/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booking for Rock Night cancelled');
    expect(screen.getByRole('article', { name: 'Rock Night' })).toHaveTextContent('Cancelled');
    expect(bookingsApi.cancel).toHaveBeenCalledWith('stored-jwt', upcoming.id);
  });

  it('shows why a cancellation failed', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue({ bookings: [upcoming] });
    vi.mocked(bookingsApi.cancel).mockRejectedValue(new ApiError(409, 'Event has already started'));
    const { user } = renderApp('/bookings');

    const rock = await screen.findByRole('article', { name: 'Rock Night' });
    await user.click(within(rock).getByRole('button', { name: /cancel booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Event has already started');
  });

  it('points users without bookings to the events page', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue({ bookings: [] });
    renderApp('/bookings');

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/events');
  });
});
