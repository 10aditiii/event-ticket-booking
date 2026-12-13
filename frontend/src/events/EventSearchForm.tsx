import type { FormEvent } from 'react';
import { FormField } from '../components/FormField';
import { SelectField } from '../components/SelectField';
import { Button } from '../components/Button';
import { categoryOptions } from './categories';
import type { SearchForm } from './filters';

interface EventSearchFormProps {
  form: SearchForm;
  onChange: (form: SearchForm) => void;
  onSearch: () => void;
  onClear: () => void;
}

export function EventSearchForm({ form, onChange, onSearch, onClear }: EventSearchFormProps) {
  function field(key: keyof SearchForm) {
    return {
      value: form[key],
      onChange: (e: { target: { value: string } }) => onChange({ ...form, [key]: e.target.value }),
    };
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSearch();
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4">
      <FormField label="Name" placeholder="e.g. Rock" {...field('name')} />
      <FormField label="Venue" placeholder="e.g. Mumbai" {...field('venue')} />
      <SelectField label="Category" options={[{ value: '', label: 'Any category' }, ...categoryOptions]} {...field('category')} />
      <div className="grid grid-cols-2 gap-2">
        <FormField label="Min price" type="number" min="0" step="0.01" placeholder="₹" {...field('minPrice')} />
        <FormField label="Max price" type="number" min="0" step="0.01" placeholder="₹" {...field('maxPrice')} />
      </div>
      <FormField label="From date" type="date" {...field('fromDate')} />
      <FormField label="To date" type="date" {...field('toDate')} />
      <div className="flex items-end gap-2 sm:col-span-2">
        <Button type="submit" className="flex-1">Search</Button>
        <Button variant="secondary" onClick={onClear}>Clear</Button>
      </div>
    </form>
  );
}
