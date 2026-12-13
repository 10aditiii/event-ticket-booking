import type { AppEvent } from '../api/types';
import { formatDateTime, formatPrice } from '../shared/format';
import { Button } from '../components/Button';
import { categoryStyles } from './categories';

interface EventCardProps {
  event: AppEvent;
  onBook?: (event: AppEvent) => void;
}

/** One event in the grid. aria-label lets tests and screen readers find a card by event name. */
export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable === 0;
  const started = new Date(event.startsAt) <= new Date();
  const style = categoryStyles[event.category];

  return (
    <article aria-label={event.name} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`flex h-24 items-center justify-center bg-gradient-to-br text-5xl ${style.banner}`} aria-hidden="true">
        {style.emoji}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}>{style.label}</span>
          <span className="font-mono text-xs text-slate-400">{event.code}</span>
        </div>
        <h2 className="text-lg font-bold text-slate-900">{event.name}</h2>
        <p className="text-sm text-slate-600">📍 {event.venue}</p>
        <p className="text-sm text-slate-600">🗓️ {formatDateTime(event.startsAt)}</p>
        <div className="mt-auto flex items-end justify-between pt-3">
          <div>
            <p className="text-xl font-bold text-indigo-700">{formatPrice(event.price)}</p>
            <p className={`text-xs font-medium ${soldOut ? 'text-red-600' : event.seatsAvailable <= 10 ? 'text-amber-600' : 'text-slate-500'}`}>
              {started ? 'Already started' : soldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
            </p>
          </div>
          <Button disabled={soldOut || started} onClick={() => onBook?.(event)}>
            {started ? 'Started' : soldOut ? 'Sold out' : 'Book'}
          </Button>
        </div>
      </div>
    </article>
  );
}
