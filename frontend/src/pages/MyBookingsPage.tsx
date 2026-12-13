import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { bookingsApi } from '../api/endpoints';
import type { MyBooking } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../shared/errors';
import { Alert } from '../components/Alert';
import { BookingCard } from '../bookings/BookingCard';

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
        <div className="rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center text-slate-500">
          <p>You have no bookings yet.</p>
          <Link to="/events" className="mt-2 inline-block font-semibold text-indigo-600 hover:underline">
            Browse events
          </Link>
        </div>
      )}
      <div className="space-y-4">
        {bookings?.map((booking) => (
          <BookingCard key={booking.id} booking={booking} onCancel={handleCancel} />
        ))}
      </div>
    </div>
  );
}
