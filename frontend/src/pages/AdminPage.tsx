import { useCallback, useEffect, useState } from 'react';
import { eventsApi, type EventInput } from '../api/endpoints';
import type { AppEvent } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../shared/errors';
import { pluralize } from '../shared/format';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { EventForm } from '../admin/EventForm';
import { EventsTable } from '../admin/EventsTable';
import { toEventUpdate } from '../admin/eventFormValues';
import { ConfirmDeleteDialog } from '../admin/ConfirmDeleteDialog';
import { AddSeatsDialog } from '../admin/AddSeatsDialog';

export function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<AppEvent[]>([]);
  const [editing, setEditing] = useState<AppEvent | null>(null);
  const [deleting, setDeleting] = useState<AppEvent | null>(null);
  const [addingSeats, setAddingSeats] = useState<AppEvent | null>(null);
  const closeDialogs = useCallback(() => {
    setDeleting(null);
    setAddingSeats(null);
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setEvents((await eventsApi.list(token!)).events);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  /** Saves the form. Errors are left to EventForm so they appear next to the inputs. */
  async function handleSave(input: EventInput) {
    setNotice(null);
    if (editing) {
      const { event } = await eventsApi.update(token!, editing.id, toEventUpdate(input));
      setEditing(null);
      setNotice(`Updated ${event.name}`);
    } else {
      const { event } = await eventsApi.create(token!, input);
      setNotice(`Created ${event.name}`);
    }
    await load();
  }

  async function handleDelete(event: AppEvent) {
    await eventsApi.remove(token!, event.id);
    setDeleting(null);
    setNotice(`Deleted ${event.name}`);
    await load();
  }

  async function handleAddSeats(event: AppEvent, seats: number) {
    await eventsApi.addSeats(token!, event.id, seats);
    setAddingSeats(null);
    setNotice(`Added ${pluralize(seats, 'seat')} to ${event.name}`);
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Manage events</h1>
        <p className="mt-1 text-slate-500">Create, edit and remove events, or add more seats.</p>
      </div>
      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      <EventForm
        key={editing?.id ?? 'new'}
        editing={editing ?? undefined}
        onSubmit={handleSave}
        onCancel={() => setEditing(null)}
      />
      <h2 className="text-xl font-bold text-slate-900">Upcoming events</h2>
      <EventsTable
        events={events}
        actions={(event) => (
          <>
            <Button variant="secondary" onClick={() => setEditing(event)}>Edit</Button>
            <Button variant="secondary" onClick={() => { setNotice(null); setAddingSeats(event); }}>Add seats</Button>
            <Button variant="danger" onClick={() => { setNotice(null); setDeleting(event); }}>Delete</Button>
          </>
        )}
      />
      {deleting && <ConfirmDeleteDialog event={deleting} onConfirm={() => handleDelete(deleting)} onClose={closeDialogs} />}
      {addingSeats && (
        <AddSeatsDialog event={addingSeats} onConfirm={(seats) => handleAddSeats(addingSeats, seats)} onClose={closeDialogs} />
      )}
    </div>
  );
}
