const priceFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** 1499 → "₹1,499.00" */
export function formatPrice(amount: number): string {
  return priceFormat.format(amount);
}

/** ISO date-time → e.g. "Sat, 1 Jun 2030, 7:30 pm", in the viewer's own time zone. */
export function formatDateTime(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** pluralize(1, 'ticket') → "1 ticket"; pluralize(3, 'ticket') → "3 tickets" */
export function pluralize(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}
