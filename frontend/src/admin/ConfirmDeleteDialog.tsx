import { useEffect } from 'react';
import type { AppEvent } from '../api/types';
import { useSubmit } from '../shared/useSubmit';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';

interface ConfirmDeleteDialogProps {
  event: AppEvent;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmDeleteDialog({ event, onConfirm, onClose }: ConfirmDeleteDialogProps) {
  const { error, submitting, run } = useSubmit();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
        <h2 id="delete-title" className="text-xl font-bold text-slate-900">Delete {event.name}?</h2>
        <p className="text-sm text-slate-600">
          This cannot be undone. All bookings for this event will be deleted too.
        </p>
        {error && <Alert>{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Keep event</Button>
          <Button variant="danger" disabled={submitting} onClick={() => run(onConfirm)}>
            {submitting ? 'Deleting…' : 'Delete event'}
          </Button>
        </div>
      </div>
    </div>
  );
}
