// zod/mini rather than zod: it tree-shakes, so the web app ships only what this uses.
import * as z from 'zod/mini';
import type { Amount } from './amount';
import type { Times } from './times';

/** One line of a Recipe's ingredient list (ADR-0003). */
export interface Ingredient extends Amount {
  /** As written in the Recipe Language ("EL", "Prise", "Bund"), never normalised. */
  readonly unit?: string | undefined;
  readonly name: string;
  readonly remark?: string | undefined;
}

/** An ordered list of Ingredients with an optional heading, e.g. "zum Überbacken". */
export interface IngredientGroup {
  readonly heading?: string | undefined;
  readonly ingredients: readonly Ingredient[];
}

/** A Recipe as a Member creates or changes it. Times are whole minutes. */
export interface RecipeInput extends Times {
  readonly title: string;
  readonly servings: number;
  /** ISO 639 code of the language the Recipe is written in, e.g. `de`. */
  readonly recipeLanguage: string;
  readonly tags: readonly string[];
  readonly note?: string | undefined;
  readonly sourceUrl?: string | undefined;
  /** At least one. */
  readonly ingredientGroups: readonly IngredientGroup[];
  /** Plain text each; line breaks within a Step are kept. */
  readonly steps: readonly string[];
}

// Every validation message is a key, not a sentence: the web app shows it in
// the UI Language (`recipe.errors.<key>`), and the API returns it in a 400.

/** Removes the keys of optional fields that were left empty. */
function compact<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

/** Text a Member must give. */
const requiredText = (maxLength: number) =>
  z
    .string({ error: 'required' })
    .check(z.trim(), z.minLength(1, 'required'), z.maxLength(maxLength, 'tooLong'));

/** Text a Member may leave empty: then it is left out. */
const optionalText = (maxLength: number) =>
  z.pipe(
    z.optional(z.string().check(z.trim(), z.maxLength(maxLength, 'tooLong'))),
    z.transform((text) => text || undefined),
  );

const minutes = z.int({ error: 'minutes' }).check(z.gte(0, 'minutes'), z.lte(100_000, 'minutes'));
const amount = z.number({ error: 'amount' }).check(z.gt(0, 'amount'), z.lte(1_000_000, 'amount'));

const ingredientSchema = z.pipe(
  z
    .object({
      amount: z.optional(amount),
      /** Upper bound of a range such as "1–2". */
      amountMax: z.optional(amount),
      unit: optionalText(50),
      name: requiredText(200),
      remark: optionalText(200),
    })
    .check(
      z.refine(
        ({ amount, amountMax }) =>
          amountMax === undefined || (amount !== undefined && amountMax > amount),
        { path: ['amount'], error: 'amountRange' },
      ),
    ),
  z.transform(compact),
);

const ingredientGroupSchema = z.pipe(
  z.object({
    heading: optionalText(200),
    ingredients: z
      .array(ingredientSchema)
      .check(z.minLength(1, 'atLeastOneIngredient'), z.maxLength(100, 'tooMany')),
  }),
  z.transform(compact),
);

/** Checks a {@link RecipeInput}; empty optional text is left out. */
export const recipeInputSchema: z.ZodMiniType<RecipeInput> = z.pipe(
  z.object({
    title: requiredText(200),
    servings: z.int({ error: 'servings' }).check(z.gte(1, 'servings'), z.lte(1000, 'servings')),
    prepMinutes: z.optional(minutes),
    cookMinutes: z.optional(minutes),
    totalMinutes: z.optional(minutes),
    recipeLanguage: z
      .string({ error: 'recipeLanguage' })
      .check(z.regex(/^[a-z]{2,3}$/, 'recipeLanguage')),
    tags: z._default(z.array(requiredText(50)).check(z.maxLength(50, 'tooMany')), []),
    note: optionalText(10_000),
    sourceUrl: z.pipe(
      optionalText(2000),
      z.optional(z.url({ protocol: /^https?$/, error: 'url' })),
    ),
    ingredientGroups: z
      .array(ingredientGroupSchema)
      .check(z.minLength(1, 'atLeastOneIngredientGroup'), z.maxLength(20, 'tooMany')),
    steps: z._default(z.array(requiredText(5000)).check(z.maxLength(100, 'tooMany')), []),
  }),
  z.transform(compact),
);

/** A Recipe in the Collection. */
export type Recipe = RecipeInput & {
  readonly id: string;
  /** Counts the saves, starting at 1; a save based on an older version is refused. */
  readonly version: number;
  /** ISO 8601 */
  readonly createdAt: string;
  /** ISO 8601 */
  readonly updatedAt: string;
};

/** A field a Member has to correct, and why (a message key). */
export interface FieldIssue {
  /** Where in the Recipe, e.g. `['ingredientGroups', 0, 'ingredients', 1, 'name']`. */
  readonly path: (string | number)[];
  readonly message: string;
}

export type ParseRecipeResult =
  | { readonly success: true; readonly recipe: RecipeInput }
  | { readonly success: false; readonly issues: FieldIssue[] };

/** Checks what a Member entered; the same check runs in the web app and in the API. */
export function parseRecipeInput(input: unknown): ParseRecipeResult {
  const result = recipeInputSchema.safeParse(input, { error: () => 'invalid' });
  if (result.success) return { success: true, recipe: result.data };
  return {
    success: false,
    issues: result.error.issues.map(({ path, message }) => ({
      path: path.map((segment) => (typeof segment === 'number' ? segment : String(segment))),
      message,
    })),
  };
}
