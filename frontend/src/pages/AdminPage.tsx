import { useCallback, useEffect, useState } from 'react';
import { eventsApi, type EventInput } from '../api/endpoints';
import type { AppEvent } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../shared/errors';
import { formatDateTime, formatPrice } from '../shared/format';
import { Alert } from '../components/Alert';
import { EventForm } from '../admin/EventForm';

export function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<AppEvent[]>([]);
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

  async function handleCreate(input: EventInput) {
    setNotice(null);
    const { event } = await eventsApi.create(token!, input);
    setNotice(`Created ${event.name}`);
    await load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Manage events</h1>
      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      <EventForm onSubmit={handleCreate} />
      <table>
        <thead>
          <tr>
            <th>Code</th><th>Name</th><th>Starts</th><th>Price</th><th>Seats</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id}>
              <td>{event.code}</td>
              <td>{event.name}</td>
              <td>{formatDateTime(event.startsAt)}</td>
              <td>{formatPrice(event.price)}</td>
              <td>{event.seatsAvailable}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
