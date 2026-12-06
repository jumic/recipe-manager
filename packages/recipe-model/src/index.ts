// What the web app and the API share: the Recipe schema, the Member, and the
// pure functions that read and write a Recipe's amounts and times.

export { type Amount, formatAmount, parseAmount } from './amount';
export {
  type FieldIssue,
  type Ingredient,
  type IngredientGroup,
  type ParseRecipeResult,
  parseRecipeInput,
  type Recipe,
  type RecipeInput,
} from './recipe';
export { type Times, totalTime } from './times';

/** A person who can sign in and use the Collection, as `GET /api/me` returns it. */
export interface Member {
  /** Cognito `sub` of the Member. */
  readonly id: string;
  readonly email: string;
}
