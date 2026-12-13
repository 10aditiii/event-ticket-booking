import { useState, type FormEvent } from 'react';
import type { AppEvent } from '../api/types';
import { formatDateTime, formatPrice } from '../shared/format';
import { useSubmit } from '../shared/useSubmit';
import { FormField } from '../components/FormField';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Modal, ModalActions } from '../components/Modal';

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
    <Modal title={`Book ${event.name}`} onClose={onClose} onSubmit={handleSubmit}>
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
      <ModalActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Booking…' : 'Confirm booking'}
        </Button>
      </ModalActions>
    </Modal>
  );
}
