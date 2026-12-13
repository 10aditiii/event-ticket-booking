import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { bookingsApi } from '../api/endpoints';
import type { MyBooking } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../shared/errors';
import { formatDateTime, formatPrice, pluralize } from '../shared/format';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<MyBooking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings((await bookingsApi.mine(token!)).bookings);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCancel(booking: MyBooking) {
    setError(null);
    setNotice(null);
    try {
      await bookingsApi.cancel(token!, booking.id);
      setNotice(`Booking for ${booking.event.name} cancelled`);
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">My bookings</h1>
      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      {bookings?.length === 0 && (
        <p>
          You have no bookings yet. <Link to="/events">Browse events</Link>
        </p>
      )}
      {bookings?.map((booking) => {
        const cancellable = booking.status === 'confirmed' && new Date(booking.event.startsAt) > new Date();
        return (
          <article key={booking.id} aria-label={booking.event.name}>
            <h2>{booking.event.name}</h2>
            <p>{booking.event.venue} · {formatDateTime(booking.event.startsAt)}</p>
            <p>{pluralize(booking.tickets, 'ticket')} · {formatPrice(booking.totalPrice)}</p>
            <p>{booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</p>
            {cancellable && (
              <Button variant="danger" onClick={() => handleCancel(booking)}>
                Cancel booking
              </Button>
            )}
          </article>
        );
      })}
    </div>
  );
}
