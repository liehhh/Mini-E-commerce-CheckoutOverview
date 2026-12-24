const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function formatCents(cents: number) {
  return usd.format(cents / 100);
}

const dateTime = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeStyle: 'short',
});

// Shows the time in the customer's own time zone.
export function formatDate(isoDate: string) {
  return dateTime.format(new Date(isoDate));
}
