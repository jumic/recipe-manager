/** A translation key with its parameters, for a time in whole minutes: "45 min", "1 h 15 min". */
export function timeTranslation(minutes: number): { key: string; params: Record<string, number> } {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return { key: 'time.minutes', params: { minutes } };
  if (rest === 0) return { key: 'time.hours', params: { hours } };
  return { key: 'time.hoursMinutes', params: { hours, minutes: rest } };
}
