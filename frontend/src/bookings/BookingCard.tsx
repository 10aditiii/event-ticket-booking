import type { MyBooking } from '../api/types';
import { formatDateTime, formatPrice, pluralize } from '../shared/format';
import { Button } from '../components/Button';
import { categoryStyles } from '../events/categories';
import { canCancel } from './rules';

interface BookingCardProps {
  booking: MyBooking;
  onCancel: (booking: MyBooking) => void;
}

export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const { event } = booking;
  const confirmed = booking.status === 'confirmed';

  return (
    <article
      aria-label={event.name}
      className={`flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center ${confirmed ? '' : 'opacity-70'}`}
    >
      <div className="text-4xl" aria-hidden="true">{categoryStyles[event.category].emoji}</div>
      <div className="flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold text-slate-900">{event.name}</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              confirmed ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {confirmed ? 'Confirmed' : 'Cancelled'}
          </span>
        </div>
        <p className="text-sm text-slate-600">📍 {event.venue} · 🗓️ {formatDateTime(event.startsAt)}</p>
        <p className="text-sm text-slate-600">
          {pluralize(booking.tickets, 'ticket')} · <span className="font-semibold text-slate-900">{formatPrice(booking.totalPrice)}</span>
          <span className="text-slate-400"> · booked {formatDateTime(booking.bookedAt)}</span>
        </p>
      </div>
      {canCancel(booking) && (
        <Button variant="danger" onClick={() => onCancel(booking)}>
          Cancel booking
        </Button>
      )}
    </article>
  );
}
