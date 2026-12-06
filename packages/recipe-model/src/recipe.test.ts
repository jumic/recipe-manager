import { describe, expect, it } from 'vitest';
import { parseRecipeInput } from './recipe';

/** Lasagne as a Member enters it: two Ingredient Groups, one with a heading. */
const lasagne = {
  title: 'Lasagne',
  servings: 4,
  prepMinutes: 30,
  cookMinutes: 45,
  recipeLanguage: 'de',
  tags: ['Pasta', 'Ofen'],
  note: 'Am Vortag zubereiten.',
  sourceUrl: 'https://example.com/lasagne',
  ingredientGroups: [
    {
      ingredients: [
        { amount: 500, unit: 'g', name: 'Hackfleisch', remark: 'gemischt' },
        { amount: 0.5, unit: 'Bund', name: 'Basilikum' },
        { amount: 1, amountMax: 2, name: 'Knoblauchzehen' },
      ],
    },
    { heading: 'zum Überbacken', ingredients: [{ amount: 200, unit: 'g', name: 'Mozzarella' }] },
  ],
  steps: ['Hackfleisch anbraten.', 'Schichten.\nIm Ofen backen.'],
};

describe('parseRecipeInput', () => {
  it('accepts a complete Recipe as it is', () => {
    expect(parseRecipeInput(lasagne)).toEqual({ success: true, recipe: lasagne });
  });

  it('accepts a Recipe with only a title, Servings, Recipe Language and one Ingredient', () => {
    const minimal = {
      title: 'Pesto',
      servings: 2,
      recipeLanguage: 'it',
      ingredientGroups: [{ ingredients: [{ name: 'Basilico' }] }],
    };

    expect(parseRecipeInput(minimal)).toEqual({
      success: true,
      recipe: { ...minimal, tags: [], steps: [] },
    });
  });

  it('trims text and leaves out optional text that is empty', () => {
    const result = parseRecipeInput({
      ...lasagne,
      title: '  Lasagne ',
      note: ' ',
      sourceUrl: '',
      ingredientGroups: [
        { heading: '', ingredients: [{ unit: ' ', name: ' Basilikum ', remark: '' }] },
      ],
    });

    expect(result).toMatchObject({
      success: true,
      recipe: { title: 'Lasagne', ingredientGroups: [{ ingredients: [{ name: 'Basilikum' }] }] },
    });
    const recipe = result.success ? result.recipe : undefined;
    expect(recipe).not.toHaveProperty('note');
    expect(recipe).not.toHaveProperty('sourceUrl');
    expect(recipe?.ingredientGroups[0]).not.toHaveProperty('heading');
    expect(recipe?.ingredientGroups[0]?.ingredients[0]).toEqual({ name: 'Basilikum' });
  });

  it('keeps the line breaks in a Step', () => {
    const result = parseRecipeInput(lasagne);

    expect(result.success && result.recipe.steps[1]).toBe('Schichten.\nIm Ofen backen.');
  });

  it.each<[string, Record<string, unknown>, (string | number)[], string]>([
    ['an empty title', { title: ' ' }, ['title'], 'required'],
    ['no Servings', { servings: undefined }, ['servings'], 'servings'],
    ['0 Servings', { servings: 0 }, ['servings'], 'servings'],
    ['2.5 Servings', { servings: 2.5 }, ['servings'], 'servings'],
    ['a prep time in part-minutes', { prepMinutes: 1.5 }, ['prepMinutes'], 'minutes'],
    ['a negative cook time', { cookMinutes: -5 }, ['cookMinutes'], 'minutes'],
    [
      'an unknown Recipe Language',
      { recipeLanguage: 'German' },
      ['recipeLanguage'],
      'recipeLanguage',
    ],
    ['an empty Tag', { tags: ['Pasta', ' '] }, ['tags', 1], 'required'],
    ['a Source URL that is no web address', { sourceUrl: 'example' }, ['sourceUrl'], 'url'],
    ['a Source URL of another kind', { sourceUrl: 'javascript:alert(1)' }, ['sourceUrl'], 'url'],
    [
      'no Ingredient Group',
      { ingredientGroups: [] },
      ['ingredientGroups'],
      'atLeastOneIngredientGroup',
    ],
    [
      'an Ingredient Group without Ingredients',
      { ingredientGroups: [{ heading: 'zum Überbacken', ingredients: [] }] },
      ['ingredientGroups', 0, 'ingredients'],
      'atLeastOneIngredient',
    ],
    [
      'an Ingredient without a name',
      { ingredientGroups: [{ ingredients: [{ amount: 2, unit: 'EL', name: '' }] }] },
      ['ingredientGroups', 0, 'ingredients', 0, 'name'],
      'required',
    ],
    [
      'an amount of 0',
      { ingredientGroups: [{ ingredients: [{ amount: 0, name: 'Salz' }] }] },
      ['ingredientGroups', 0, 'ingredients', 0, 'amount'],
      'amount',
    ],
    [
      'a range that goes down',
      { ingredientGroups: [{ ingredients: [{ amount: 2, amountMax: 1, name: 'Eier' }] }] },
      ['ingredientGroups', 0, 'ingredients', 0, 'amount'],
      'amountRange',
    ],
    [
      'a range without its lower bound',
      { ingredientGroups: [{ ingredients: [{ amountMax: 2, name: 'Eier' }] }] },
      ['ingredientGroups', 0, 'ingredients', 0, 'amount'],
      'amountRange',
    ],
    ['an empty Step', { steps: ['Anbraten.', ''] }, ['steps', 1], 'required'],
    ['a title longer than 200 characters', { title: 'x'.repeat(201) }, ['title'], 'tooLong'],
    ['more than 100 Steps', { steps: Array(101).fill('Rühren.') }, ['steps'], 'tooMany'],
  ])('rejects %s', (_, change, path, message) => {
    expect(parseRecipeInput({ ...lasagne, ...change })).toEqual({
      success: false,
      issues: [{ path, message }],
    });
  });

  it('reports every invalid field at once', () => {
    const result = parseRecipeInput({ ...lasagne, title: '', servings: 0 });

    expect(result.success ? [] : result.issues.map((issue) => issue.path)).toEqual([
      ['title'],
      ['servings'],
    ]);
  });

  it.each([null, 'Lasagne', []])('rejects %o, which is no Recipe at all', (input) => {
    expect(parseRecipeInput(input)).toMatchObject({ success: false });
  });

  it('does not keep fields a Recipe does not have', () => {
    const result = parseRecipeInput({ ...lasagne, id: 'chosen-by-client', version: 7 });

    expect(result).toEqual({ success: true, recipe: lasagne });
  });
});
