import { useEffect, useState, type FormEvent } from 'react';
import type { AppEvent } from '../api/types';
import { useSubmit } from '../shared/useSubmit';
import { FormField } from '../components/FormField';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';

interface AddSeatsDialogProps {
  event: AppEvent;
  onConfirm: (seats: number) => Promise<void>;
  onClose: () => void;
}

export function AddSeatsDialog({ event, onConfirm, onClose }: AddSeatsDialogProps) {
  const [seats, setSeats] = useState('10');
  const { error, submitting, run } = useSubmit();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    run(() => onConfirm(Number(seats)));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <form role="dialog" aria-modal="true" aria-labelledby="add-seats-title" onSubmit={handleSubmit} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
        <h2 id="add-seats-title" className="text-xl font-bold text-slate-900">Add seats to {event.name}</h2>
        <p className="text-sm text-slate-600">{event.seatsAvailable} seats available now</p>
        {error && <Alert>{error}</Alert>}
        <FormField label="Seats to add" type="number" min="1" step="1" required autoFocus value={seats} onChange={(e) => setSeats(e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={submitting}>{submitting ? 'Adding…' : 'Add seats'}</Button>
        </div>
      </form>
    </div>
  );
}
