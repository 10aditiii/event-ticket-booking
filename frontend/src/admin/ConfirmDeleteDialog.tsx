import type { AppEvent } from '../api/types';
import { useSubmit } from '../shared/useSubmit';
import { Modal, ModalActions } from '../components/Modal';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';

interface ConfirmDeleteDialogProps {
  event: AppEvent;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Asks the admin to confirm, because deleting an event also deletes its bookings. */
export function ConfirmDeleteDialog({ event, onConfirm, onClose }: ConfirmDeleteDialogProps) {
  const { error, submitting, run } = useSubmit();

  return (
    <Modal title={`Delete ${event.name}?`} onClose={onClose}>
      <p className="text-sm text-slate-600">
        This cannot be undone. All bookings for this event will be deleted too.
      </p>
      {error && <Alert>{error}</Alert>}
      <ModalActions>
        <Button variant="secondary" onClick={onClose}>
          Keep event
        </Button>
        <Button variant="danger" disabled={submitting} onClick={() => run(onConfirm)}>
          {submitting ? 'Deleting…' : 'Delete event'}
        </Button>
      </ModalActions>
    </Modal>
  );
}
