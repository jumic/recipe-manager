import { describe, expect, it } from 'vitest';
import { totalTime } from './times';

describe('totalTime', () => {
  it('is the total time when the Recipe gives one', () => {
    expect(totalTime({ prepMinutes: 15, cookMinutes: 30, totalMinutes: 60 })).toBe(60);
  });

  it.each([
    [{ prepMinutes: 15, cookMinutes: 30 }, 45],
    [{ prepMinutes: 15 }, 15],
    [{ cookMinutes: 30 }, 30],
  ])('is prep + cook time when the total is empty: %o', (times, expected) => {
    expect(totalTime(times)).toBe(expected);
  });

  it('is unknown when the Recipe gives no time at all', () => {
    expect(totalTime({})).toBeUndefined();
  });
});
