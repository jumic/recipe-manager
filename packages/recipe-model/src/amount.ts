/** An Ingredient's amount: a number, or a range when `amountMax` is set (ADR-0003). */
export interface Amount {
  readonly amount?: number | undefined;
  /** Upper bound of a range such as "1–2". */
  readonly amountMax?: number | undefined;
}

/** Fractions written as one character, for the part of an amount after the whole number. */
const tidyFractions: readonly [number, string][] = [
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
];

/** Close enough to count as a tidy fraction: 0.333 is ⅓, 0.3 is not. */
const tolerance = 0.005;

/**
 * An amount as a cook reads it: "½", "1½", "1–2", and decimals in the
 * Recipe Language's own notation ("0,2" in German) where no tidy fraction fits.
 */
export function formatAmount({ amount, amountMax }: Amount, recipeLanguage: string): string {
  if (amount === undefined) return '';
  const from = formatNumber(amount, recipeLanguage);
  return amountMax === undefined ? from : `${from}–${formatNumber(amountMax, recipeLanguage)}`;
}

function formatNumber(value: number, recipeLanguage: string): string {
  const whole = Math.floor(value + tolerance);
  const fraction = value - whole;
  if (Math.abs(fraction) < tolerance) return String(whole);
  const tidy = tidyFractions.find(([share]) => Math.abs(fraction - share) < tolerance);
  if (tidy) return whole === 0 ? tidy[1] : `${whole}${tidy[1]}`;
  return new Intl.NumberFormat(recipeLanguage, {
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(value);
}

const fractionCharacters = new Map(tidyFractions.map(([share, character]) => [character, share]));

/** "2", "1,5", "1/2", "½", "1½", "1 ½", "1 1/2". */
const numberPattern = /^(\d+(?:[.,]\d+)?)?\s*(?:([¼⅓½⅔¾])|(\d+)\/(\d+))?$/;

/**
 * Reads an amount as a Member types it, with "-" or "–" for a range. `{}` for
 * no amount; `undefined` when the text is not an amount.
 */
export function parseAmount(text: string): Amount | undefined {
  const trimmed = text.trim();
  if (trimmed === '') return {};
  const parts = trimmed.split(/\s*[-–]\s*/);
  if (parts.length > 2) return undefined;
  const [amount, amountMax] = parts.map(parseNumber);
  if (amount === undefined) return undefined;
  if (parts.length === 1) return { amount };
  return amountMax === undefined ? undefined : { amount, amountMax };
}

function parseNumber(text: string): number | undefined {
  const match = numberPattern.exec(text);
  if (!match) return undefined;
  const [, whole, character, numerator, denominator] = match;
  if (whole === undefined && character === undefined && numerator === undefined) return undefined;
  let value = whole === undefined ? 0 : Number(whole.replace(',', '.'));
  if (character !== undefined) value += fractionCharacters.get(character)!;
  if (numerator !== undefined) {
    if (Number(denominator) === 0) return undefined;
    value += Number(numerator) / Number(denominator);
  }
  return value;
}
