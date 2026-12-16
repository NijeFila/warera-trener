export function formatGold(value: number | null): string {
  if (value === null) return "nepoznato";
  return `${Math.round(value).toLocaleString("sr-RS")} G`;
}

// Hourly pay and per-action values are often a fraction of a gold, which formatGold would round to
// a misleading "0 G". Below 10 G keep up to two decimals.
export function formatSmallGold(value: number | null): string {
  if (value === null) return "nepoznato";
  if (Math.abs(value) >= 10) return formatGold(value);
  return `${value.toLocaleString("sr-RS", { maximumFractionDigits: 2 })} G`;
}
