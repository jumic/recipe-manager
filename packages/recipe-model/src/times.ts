/** A Recipe's times, in whole minutes, each optional. */
export interface Times {
  readonly prepMinutes?: number | undefined;
  readonly cookMinutes?: number | undefined;
  readonly totalMinutes?: number | undefined;
}

/** The total time as given, otherwise prep + cook time; unknown without any time. */
export function totalTime({ prepMinutes, cookMinutes, totalMinutes }: Times): number | undefined {
  if (totalMinutes !== undefined) return totalMinutes;
  if (prepMinutes === undefined && cookMinutes === undefined) return undefined;
  return (prepMinutes ?? 0) + (cookMinutes ?? 0);
}
