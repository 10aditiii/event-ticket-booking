import { useState, type FormEvent } from 'react';
import type { AppEvent } from '../api/types';
import { formatDateTime, formatPrice } from '../shared/format';
import { useSubmit } from '../shared/useSubmit';
import { FormField } from '../components/FormField';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';

interface BookingDialogProps {
  event: AppEvent;
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
}

/** A modal where the user picks how many tickets to book and sees the total. */
export function BookingDialog({ event, onConfirm, onClose }: BookingDialogProps) {
  const [tickets, setTickets] = useState('1');
  const { error, submitting, run } = useSubmit();
  const count = Number(tickets);
  const total = Number.isInteger(count) && count > 0 ? event.price * count : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await run(() => onConfirm(count));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2 id="booking-title" className="text-xl font-bold text-slate-900">
          Book {event.name}
        </h2>
        <p className="text-sm text-slate-600">
          {event.venue} · {formatDateTime(event.startsAt)}
        </p>
        <p className="text-sm text-slate-600">
          {formatPrice(event.price)} per ticket · {event.seatsAvailable} seats left
        </p>
        {error && <Alert>{error}</Alert>}
        <FormField
          label="Tickets"
          type="number"
          min="1"
          max={event.seatsAvailable}
          step="1"
          required
          value={tickets}
          onChange={(e) => setTickets(e.target.value)}
        />
        <p className="text-lg font-semibold text-indigo-700">Total: {formatPrice(total)}</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </Button>
        </div>
      </form>
    </div>
  );
}
