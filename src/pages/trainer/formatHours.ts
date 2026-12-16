// Whole hours and minutes; zero or less means the bar is already full ("puna je").
export function formatHours(hours: number): string {
  if (hours <= 0) return "puna je";
  const totalMinutes = Math.round(hours * 60);
  const whole = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (whole === 0) return `${minutes} min`;
  return minutes === 0 ? `${whole} h` : `${whole} h ${minutes} min`;
}
