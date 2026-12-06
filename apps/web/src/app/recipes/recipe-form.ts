import type {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
} from '@angular/forms';
import { type FieldIssue, parseAmount } from '@recipe-manager/recipe-model';

// The edit form's model: plain text as a Member types it, turned into a
// RecipeInput for the shared schema, whose issues come back onto the fields.

export type IngredientForm = FormGroup<{
  /** "2", "1/2", "1–2": read by parseAmount. */
  amount: FormControl<string>;
  unit: FormControl<string>;
  name: FormControl<string>;
  remark: FormControl<string>;
}>;

export type IngredientGroupForm = FormGroup<{
  heading: FormControl<string>;
  ingredients: FormArray<IngredientForm>;
}>;

export type RecipeForm = FormGroup<{
  title: FormControl<string>;
  servings: FormControl<number | null>;
  prepMinutes: FormControl<number | null>;
  cookMinutes: FormControl<number | null>;
  totalMinutes: FormControl<number | null>;
  recipeLanguage: FormControl<string>;
  /** Separated by commas. */
  tags: FormControl<string>;
  note: FormControl<string>;
  sourceUrl: FormControl<string>;
  ingredientGroups: FormArray<IngredientGroupForm>;
  steps: FormArray<FormControl<string>>;
}>;

export function ingredientForm(fb: NonNullableFormBuilder): IngredientForm {
  return fb.group({ amount: '', unit: '', name: '', remark: '' });
}

export function ingredientGroupForm(fb: NonNullableFormBuilder): IngredientGroupForm {
  return fb.group({ heading: '', ingredients: fb.array([ingredientForm(fb)]) });
}

/** An empty Recipe: one Ingredient Group with one Ingredient, and one Step. */
export function recipeForm(fb: NonNullableFormBuilder, recipeLanguage: string): RecipeForm {
  return fb.group({
    title: '',
    servings: fb.control<number | null>(null),
    prepMinutes: fb.control<number | null>(null),
    cookMinutes: fb.control<number | null>(null),
    totalMinutes: fb.control<number | null>(null),
    recipeLanguage,
    tags: '',
    note: '',
    sourceUrl: '',
    ingredientGroups: fb.array([ingredientGroupForm(fb)]),
    steps: fb.array([fb.control('')]),
  });
}

/** What the Member entered, for parseRecipeInput to check. */
export function toRecipeInput(value: ReturnType<RecipeForm['getRawValue']>): unknown {
  const { servings, prepMinutes, cookMinutes, totalMinutes, tags, ingredientGroups } = value;
  return {
    ...value,
    servings: servings ?? undefined,
    prepMinutes: prepMinutes ?? undefined,
    cookMinutes: cookMinutes ?? undefined,
    totalMinutes: totalMinutes ?? undefined,
    tags: tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag !== ''),
    ingredientGroups: ingredientGroups.map((group) => ({
      ...group,
      ingredients: group.ingredients.map(({ amount, ...ingredient }) => ({
        ...ingredient,
        // An amount that cannot be read is NaN, which the schema reports on this field.
        ...(parseAmount(amount) ?? { amount: Number.NaN }),
      })),
    })),
  };
}

/**
 * Puts each issue on the field it is about: the deepest control its path
 * reaches, e.g. the Tags field for an issue with one Tag, or the form itself.
 */
export function showIssues(form: RecipeForm, issues: readonly FieldIssue[]): void {
  for (const { path, message } of issues) {
    let control: AbstractControl = form;
    for (let depth = path.length; depth > 0; depth--) {
      const reached = form.get(path.slice(0, depth));
      if (reached) {
        control = reached;
        break;
      }
    }
    control.setErrors({ ...control.errors, recipe: message });
  }
  form.markAllAsTouched();
}

/** Validation messages of the Recipe schema that have a translation. */
const knownMessages = new Set([
  'required',
  'servings',
  'minutes',
  'recipeLanguage',
  'url',
  'atLeastOneIngredientGroup',
  'atLeastOneIngredient',
  'amount',
  'amountRange',
  'tooLong',
  'tooMany',
]);

/** The translation key of a control's issue, if it has one. */
export function issueKey(control: AbstractControl): string | undefined {
  const message: unknown = control.errors?.['recipe'];
  if (typeof message !== 'string') return undefined;
  return `recipe.errors.${knownMessages.has(message) ? message : 'invalid'}`;
}
