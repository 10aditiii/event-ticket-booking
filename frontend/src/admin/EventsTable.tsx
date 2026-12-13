import type { ReactNode } from 'react';
import type { AppEvent } from '../api/types';
import { formatDateTime, formatPrice } from '../shared/format';
import { categoryStyles } from '../events/categories';

interface EventsTableProps {
  events: AppEvent[];
  /** Buttons to show at the end of each row. */
  actions?: (event: AppEvent) => ReactNode;
}

export function EventsTable({ events, actions }: EventsTableProps) {
  if (events.length === 0) {
    return <p className="rounded-2xl bg-white p-6 text-center text-slate-500 ring-1 ring-slate-200">No upcoming events yet.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Code</th>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Starts</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Seats</th>
            {actions && <th className="px-4 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {events.map((event) => (
            <tr key={event.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-mono text-xs text-slate-500">{event.code}</td>
              <td className="px-4 py-3 font-medium text-slate-900">
                <span aria-hidden="true">{categoryStyles[event.category].emoji} </span>
                {event.name}
                <div className="text-xs font-normal text-slate-500">{event.venue}</div>
              </td>
              <td className="px-4 py-3 text-slate-600">{formatDateTime(event.startsAt)}</td>
              <td className="px-4 py-3 text-slate-900">{formatPrice(event.price)}</td>
              <td className={`px-4 py-3 font-semibold ${event.seatsAvailable === 0 ? 'text-red-600' : 'text-slate-900'}`}>
                {event.seatsAvailable}
              </td>
              {actions && <td className="px-4 py-3"><div className="flex flex-wrap justify-end gap-2">{actions(event)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
