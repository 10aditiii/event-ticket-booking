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

export function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<AppEvent[]>([]);
  const [editing, setEditing] = useState<AppEvent | null>(null);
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

  /** Runs a table action, then shows its message and reloads, or shows the error. */
  async function act(action: () => Promise<string>) {
    setError(null);
    setNotice(null);
    try {
      setNotice(await action());
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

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

  function handleDelete(event: AppEvent) {
    if (!window.confirm(`Delete ${event.name}? Its bookings will be deleted too.`)) return;
    act(async () => {
      await eventsApi.remove(token!, event.id);
      return `Deleted ${event.name}`;
    });
  }

  function handleAddSeats(event: AppEvent) {
    const answer = window.prompt(`How many seats should be added to ${event.name}?`, '10');
    if (answer === null) return;
    const seats = Number(answer);
    act(async () => {
      await eventsApi.addSeats(token!, event.id, seats);
      return `Added ${pluralize(seats, 'seat')} to ${event.name}`;
    });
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
            <Button variant="secondary" onClick={() => handleAddSeats(event)}>Add seats</Button>
            <Button variant="danger" onClick={() => handleDelete(event)}>Delete</Button>
          </>
        )}
      />
    </div>
  );
}
