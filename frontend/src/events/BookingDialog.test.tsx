import { screen, within } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { rockNight } from '../test/fixtures';
import { logInAs, stubEvents } from '../test/session';
import { bookingsApi, eventsApi } from '../api/endpoints';
import { ApiError } from '../api/client';
import type { Booking } from '../api/types';

vi.mock('../api/endpoints');

const booking: Booking = {
  id: 10,
  eventId: rockNight.id,
  userId: 2,
  tickets: 3,
  totalPrice: 4497,
  status: 'confirmed',
  bookedAt: '2030-01-01T10:00:00.000Z',
  cancelledAt: null,
};

beforeEach(() => {
  localStorage.clear();
  logInAs();
  stubEvents([rockNight]);
});

async function openDialog() {
  const view = renderApp('/events');
  const rock = await screen.findByRole('article', { name: 'Rock Night' });
  await view.user.click(within(rock).getByRole('button', { name: /book/i }));
  return { ...view, dialog: screen.getByRole('dialog', { name: /book rock night/i }) };
}

describe('Booking dialog', () => {
  it('opens for the chosen event and shows the total as the ticket count changes', async () => {
    const { user, dialog } = await openDialog();

    expect(dialog).toHaveTextContent('₹1,499.00');
    const tickets = within(dialog).getByLabelText(/tickets/i);
    await user.clear(tickets);
    await user.type(tickets, '3');

    expect(dialog).toHaveTextContent('Total: ₹4,497.00');
  });

  it('books the tickets, confirms it and reloads the events', async () => {
    vi.mocked(bookingsApi.book).mockResolvedValue({ booking });
    const { user, dialog } = await openDialog();
    const tickets = within(dialog).getByLabelText(/tickets/i);
    await user.clear(tickets);
    await user.type(tickets, '3');

    await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booked 3 tickets for Rock Night');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bookingsApi.book).toHaveBeenCalledWith('stored-jwt', rockNight.id, 3);
    expect(eventsApi.list).toHaveBeenCalledTimes(2);
  });

  it('keeps the dialog open and shows why the booking failed', async () => {
    vi.mocked(bookingsApi.book).mockRejectedValue(new ApiError(409, 'Only 2 seats left'));
    const { user, dialog } = await openDialog();

    await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Only 2 seats left');
  });

  it('can be cancelled without booking', async () => {
    const { user, dialog } = await openDialog();

    await user.click(within(dialog).getByRole('button', { name: /cancel/i }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bookingsApi.book).not.toHaveBeenCalled();
  });
});
