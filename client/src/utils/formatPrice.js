const formatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

/**
 * The single place integer cents become a display string. All arithmetic happens
 * server-side in cents; this is only ever the last step before rendering.
 */
export function formatPrice(cents) {
  return formatter.format((cents ?? 0) / 100);
}
