import { useState, type FormEvent } from 'react';
import type { EventInput } from '../api/endpoints';
import type { AppEvent } from '../api/types';
import { useSubmit } from '../shared/useSubmit';
import { FormField } from '../components/FormField';
import { SelectField } from '../components/SelectField';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { categoryOptions } from '../events/categories';
import { emptyEventForm, toEventInput, toFormValues, type EventFormValues } from './eventFormValues';

interface EventFormProps {
  /** The event being edited; leave out to create a new one. */
  editing?: AppEvent;
  onSubmit: (input: EventInput) => Promise<void>;
  onCancel?: () => void;
}

/**
 * The admin form for creating or editing an event. Inputs hold strings;
 * toEventInput converts them when sending. When editing, seats are hidden
 * because they only change through "Add seats".
 */
export function EventForm({ editing, onSubmit, onCancel }: EventFormProps) {
  const [form, setForm] = useState<EventFormValues>(() => (editing ? toFormValues(editing) : emptyEventForm));
  const { error, submitting, run } = useSubmit();
  const title = editing ? 'Edit event' : 'New event';

  function field(key: keyof EventFormValues) {
    return {
      value: form[key],
      onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
    };
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const saved = await run(() => onSubmit(toEventInput(form)));
    if (saved && !editing) setForm(emptyEventForm);
  }

  return (
    <form aria-label={title} onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Code" placeholder="ROCK-NIGHT" required {...field('code')} />
        <FormField label="Name" required {...field('name')} />
        <FormField label="Venue" required {...field('venue')} />
        <SelectField label="Category" options={categoryOptions} {...field('category')} />
        <FormField label="Starts at" type="datetime-local" required {...field('startsAt')} />
        <FormField label="Price (₹)" type="number" min="0" step="0.01" required {...field('price')} />
        {!editing && <FormField label="Seats" type="number" min="0" step="1" required {...field('seatsAvailable')} />}
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
        </Button>
        {editing && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel edit
          </Button>
        )}
      </div>
    </form>
  );
}
