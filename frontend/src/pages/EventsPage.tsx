import { useEffect, useState, type FormEvent } from 'react';
import { eventsApi, type EventFilters } from '../api/endpoints';
import { EVENT_CATEGORIES, type AppEvent } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../shared/errors';
import { formatDateTime, formatPrice } from '../shared/format';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';

const emptyForm = { name: '', venue: '', category: '', fromDate: '', toDate: '', minPrice: '', maxPrice: '' };

/** "2030-06-01" from a date input means that whole day in the user's own time zone. */
function startOfDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toISOString();
}
function endOfDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<AppEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  async function load(fetchEvents: () => Promise<{ events: AppEvent[] }>) {
    setError(null);
    try {
      setEvents((await fetchEvents()).events);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  useEffect(() => {
    load(() => eventsApi.list(token!));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const filters: EventFilters = {};
    if (form.name) filters.name = form.name;
    if (form.venue) filters.venue = form.venue;
    if (form.category) filters.category = form.category;
    if (form.fromDate) filters.from = startOfDay(form.fromDate);
    if (form.toDate) filters.to = endOfDay(form.toDate);
    if (form.minPrice) filters.minPrice = form.minPrice;
    if (form.maxPrice) filters.maxPrice = form.maxPrice;
    load(() => eventsApi.search(token!, filters));
  }

  function handleClear() {
    setForm(emptyForm);
    load(() => eventsApi.list(token!));
  }

  function field(key: keyof typeof emptyForm) {
    return {
      value: form[key],
      onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
    };
  }

  return (
    <div>
      <h1>Upcoming events</h1>
      <form onSubmit={handleSearch}>
        <label>Name<input {...field('name')} /></label>
        <label>Venue<input {...field('venue')} /></label>
        <label>
          Category
          <select {...field('category')}>
            <option value="">Any</option>
            {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>From date<input type="date" {...field('fromDate')} /></label>
        <label>To date<input type="date" {...field('toDate')} /></label>
        <label>Min price<input type="number" {...field('minPrice')} /></label>
        <label>Max price<input type="number" {...field('maxPrice')} /></label>
        <Button type="submit">Search</Button>
        <Button variant="secondary" onClick={handleClear}>Clear</Button>
      </form>
      {error && <Alert>{error}</Alert>}
      {events && (
        <>
          <p>{events.length === 0 ? 'No events found' : `${events.length} event${events.length === 1 ? '' : 's'} found`}</p>
          {events.map((e) => {
            const soldOut = e.seatsAvailable === 0;
            return (
              <article key={e.id} aria-label={e.name}>
                <h2>{e.name}</h2>
                <p>{e.venue}</p>
                <p>{formatDateTime(e.startsAt)}</p>
                <p>{formatPrice(e.price)}</p>
                <p>{soldOut ? 'Sold out' : `${e.seatsAvailable} seats left`}</p>
                <Button disabled={soldOut}>{soldOut ? 'Sold out' : 'Book'}</Button>
              </article>
            );
          })}
        </>
      )}
    </div>
  );
}
