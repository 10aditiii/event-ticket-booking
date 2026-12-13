import { useState, type FormEvent } from 'react';
import type { EventInput } from '../api/endpoints';
import type { EventCategory } from '../api/types';
import { useSubmit } from '../shared/useSubmit';
import { FormField } from '../components/FormField';
import { SelectField } from '../components/SelectField';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { categoryOptions } from '../events/categories';

const emptyForm = { code: '', name: '', venue: '', category: 'concert', startsAt: '', price: '', seatsAvailable: '' };
type EventFormValues = typeof emptyForm;

interface EventFormProps {
  onSubmit: (input: EventInput) => Promise<void>;
}

/** The admin form for a new event. Inputs hold strings; they are converted only when sending. */
export function EventForm({ onSubmit }: EventFormProps) {
  const [form, setForm] = useState<EventFormValues>(emptyForm);
  const { error, submitting, run } = useSubmit();

  function field(key: keyof EventFormValues) {
    return {
      value: form[key],
      onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
    };
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const saved = await run(() =>
      onSubmit({
        code: form.code,
        name: form.name,
        venue: form.venue,
        category: form.category as EventCategory,
        // A datetime-local value has no time zone, so the browser reads it as local time.
        startsAt: new Date(form.startsAt).toISOString(),
        price: Number(form.price),
        seatsAvailable: Number(form.seatsAvailable),
      }),
    );
    if (saved) setForm(emptyForm);
  }

  return (
    <form aria-label="New event" onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-lg font-bold text-slate-900">New event</h2>
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Code" placeholder="ROCK-NIGHT" required {...field('code')} />
        <FormField label="Name" required {...field('name')} />
        <FormField label="Venue" required {...field('venue')} />
        <SelectField label="Category" options={categoryOptions} {...field('category')} />
        <FormField label="Starts at" type="datetime-local" required {...field('startsAt')} />
        <FormField label="Price (₹)" type="number" min="0" step="0.01" required {...field('price')} />
        <FormField label="Seats" type="number" min="0" step="1" required {...field('seatsAvailable')} />
      </div>
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Saving…' : 'Create event'}
      </Button>
    </form>
  );
}
