import { describe, expect, it } from 'vitest';
import { formatAmount, parseAmount } from './amount';

describe('formatAmount', () => {
  it.each([
    [{ amount: 500 }, '500'],
    [{ amount: 0.5 }, '½'],
    [{ amount: 0.25 }, '¼'],
    [{ amount: 0.75 }, '¾'],
    [{ amount: 1 / 3 }, '⅓'],
    [{ amount: 2 / 3 }, '⅔'],
    [{ amount: 1.5 }, '1½'],
    [{ amount: 2.25 }, '2¼'],
    [{ amount: 0.333 }, '⅓'],
    [{ amount: 1, amountMax: 2 }, '1–2'],
    [{ amount: 0.5, amountMax: 1 }, '½–1'],
  ])('writes %o as %s', (amount, expected) => {
    expect(formatAmount(amount, 'de')).toBe(expected);
  });

  it.each([
    ['de', '0,2'],
    ['en', '0.2'],
  ])(
    'writes an amount without a tidy fraction as a decimal in the Recipe Language %s',
    (language, expected) => {
      expect(formatAmount({ amount: 0.2 }, language)).toBe(expected);
    },
  );

  it('writes no thousands separator', () => {
    expect(formatAmount({ amount: 1000 }, 'de')).toBe('1000');
  });

  it('writes nothing for an Ingredient without an amount', () => {
    expect(formatAmount({}, 'de')).toBe('');
  });
});

describe('parseAmount', () => {
  it.each([
    ['500', { amount: 500 }],
    ['1/2', { amount: 0.5 }],
    ['½', { amount: 0.5 }],
    ['1½', { amount: 1.5 }],
    ['1 ½', { amount: 1.5 }],
    ['1 1/2', { amount: 1.5 }],
    ['1,5', { amount: 1.5 }],
    ['1.5', { amount: 1.5 }],
    ['1–2', { amount: 1, amountMax: 2 }],
    ['1-2', { amount: 1, amountMax: 2 }],
    [' 1 - 2 ', { amount: 1, amountMax: 2 }],
    ['½–1', { amount: 0.5, amountMax: 1 }],
  ])('reads "%s" as %o', (text, expected) => {
    expect(parseAmount(text)).toEqual(expected);
  });

  it.each(['', '  '])('reads "%s" as no amount', (text) => {
    expect(parseAmount(text)).toEqual({});
  });

  it.each(['etwas', '1/0', '1-', '1/2/3', '2 EL'])('cannot read "%s"', (text) => {
    expect(parseAmount(text)).toBeUndefined();
  });

  it.each(['½', '1½', '1–2', '0,2'])('reads back what formatAmount writes: %s', (text) => {
    expect(formatAmount(parseAmount(text)!, 'de')).toBe(text);
  });
});
