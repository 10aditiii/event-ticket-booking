import { useState, type FormEvent } from 'react';
import type { AppEvent } from '../api/types';
import { useSubmit } from '../shared/useSubmit';
import { Modal, ModalActions } from '../components/Modal';
import { FormField } from '../components/FormField';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';

interface AddSeatsDialogProps {
  event: AppEvent;
  onConfirm: (seats: number) => Promise<void>;
  onClose: () => void;
}

/** Lets the admin add seats; errors (e.g. the event has started) stay inside the dialog. */
export function AddSeatsDialog({ event, onConfirm, onClose }: AddSeatsDialogProps) {
  const [seats, setSeats] = useState('10');
  const { error, submitting, run } = useSubmit();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    run(() => onConfirm(Number(seats)));
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose} onSubmit={handleSubmit}>
      <p className="text-sm text-slate-600">{event.seatsAvailable} seats available now</p>
      {error && <Alert>{error}</Alert>}
      <FormField
        label="Seats to add"
        type="number"
        min="1"
        step="1"
        required
        autoFocus
        value={seats}
        onChange={(e) => setSeats(e.target.value)}
      />
      <ModalActions>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Adding…' : 'Add seats'}
        </Button>
      </ModalActions>
    </Modal>
  );
}
