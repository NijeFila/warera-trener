// Item counts are whole units ("231", not "231.12"); a daily balance keeps one decimal but is
// never shown as a signed zero ("-0.0"), which reads as a false alarm.
export function formatUnits(value: number): string {
  return String(Math.round(value));
}

export function formatSignedBalance(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) return "0";
  const sign = rounded > 0 ? "+" : "−";
  return `${sign}${Math.abs(rounded)}`;
}
