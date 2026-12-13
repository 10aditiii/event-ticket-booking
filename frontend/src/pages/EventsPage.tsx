import { useCallback, useEffect, useState } from 'react';
import { eventsApi } from '../api/endpoints';
import type { AppEvent } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../shared/errors';
import { Alert } from '../components/Alert';
import { EventCard } from '../events/EventCard';
import { EventSearchForm } from '../events/EventSearchForm';
import { emptySearchForm, toEventFilters } from '../events/filters';

type EventsReply = { events: AppEvent[] };

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<AppEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(emptySearchForm);

  const load = useCallback(async (fetchEvents: () => Promise<EventsReply>) => {
    setError(null);
    try {
      setEvents((await fetchEvents()).events);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, []);

  const showUpcoming = useCallback(() => load(() => eventsApi.list(token!)), [load, token]);

  useEffect(() => {
    showUpcoming();
  }, [showUpcoming]);

  function handleClear() {
    setForm(emptySearchForm);
    showUpcoming();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Upcoming events</h1>
        <p className="mt-1 text-slate-500">Find something you love and grab your seats.</p>
      </div>
      <EventSearchForm
        form={form}
        onChange={setForm}
        onSearch={() => load(() => eventsApi.search(token!, toEventFilters(form)))}
        onClear={handleClear}
      />
      {error && <Alert>{error}</Alert>}
      {events && (
        <>
          <p className="text-sm font-medium text-slate-500">
            {events.length === 0 ? 'No events found' : `${events.length} event${events.length === 1 ? '' : 's'} found`}
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
