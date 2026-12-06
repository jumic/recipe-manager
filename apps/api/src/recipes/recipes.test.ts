import type { Recipe, RecipeInput } from '@recipe-manager/recipe-model';
import { describe, expect, it } from 'vitest';
import { anna, ben, request } from '../testing/api-harness.ts';

/** Lasagne as a Member enters it: two Ingredient Groups, one with a heading. */
const lasagne: RecipeInput = {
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
        { amount: 0.5, unit: 'Bund', name: 'Basilikum' },
        { amount: 1, amountMax: 2, name: 'Knoblauchzehen' },
        { name: 'Basilikum', remark: 'zum Garnieren' },
      ],
    },
    { heading: 'zum Überbacken', ingredients: [{ amount: 200, unit: 'g', name: 'Mozzarella' }] },
  ],
  steps: ['Hackfleisch anbraten.', 'Schichten.\nIm Ofen backen.'],
};

async function create(input: unknown = lasagne) {
  return request('POST', '/api/recipes', { as: anna, body: input });
}

describe('POST /api/recipes', () => {
  it('adds the Recipe to the Collection as its first version', async () => {
    const response = await create();

    const recipe = response.body as Recipe;
    expect(response.status).toBe(201);
    expect(recipe).toEqual({
      ...lasagne,
      id: recipe.id,
      version: 1,
      createdAt: recipe.createdAt,
      updatedAt: recipe.createdAt,
    });
    expect(recipe.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(Date.parse(recipe.createdAt)).not.toBeNaN();
    expect(response.headers['location']).toBe(`/api/recipes/${recipe.id}`);
  });

  it('chooses the id and version itself', async () => {
    const response = await create({ ...lasagne, id: 'chosen-by-member', version: 7 });

    expect(response.body).toMatchObject({ version: 1 });
    expect(response.body).not.toMatchObject({ id: 'chosen-by-member' });
  });

  it('rejects an invalid Recipe with the fields to correct', async () => {
    const response = await create({
      ...lasagne,
      title: ' ',
      ingredientGroups: [{ heading: 'zum Überbacken', ingredients: [{ amount: 2, name: '' }] }],
    });

    expect(response).toMatchObject({
      status: 400,
      body: {
        issues: [
          { path: ['title'], message: 'required' },
          { path: ['ingredientGroups', 0, 'ingredients', 0, 'name'], message: 'required' },
        ],
      },
    });
  });

  it('rejects a body that is not JSON', async () => {
    const response = await create('{"title": "Lasagne"');

    expect(response.status).toBe(400);
  });

  it('rejects a request without a validated token', async () => {
    const response = await request('POST', '/api/recipes', { body: lasagne });

    expect(response.status).toBe(401);
  });
});

describe('GET /api/recipes/{id}', () => {
  it('returns the Recipe as it was saved, amounts, ranges and headings included', async () => {
    const created = (await create()).body as Recipe;

    const response = await request('GET', `/api/recipes/${created.id}`, { as: anna });

    expect(response).toMatchObject({ status: 200, body: created });
  });

  it('shows every Member the same Recipe, as the Collection is shared', async () => {
    const created = (await create()).body as Recipe;

    const response = await request('GET', `/api/recipes/${created.id}`, { as: ben });

    expect(response).toMatchObject({ status: 200, body: created });
  });

  it('answers 404 for a Recipe not in the Collection', async () => {
    const response = await request('GET', '/api/recipes/00000000-0000-0000-0000-000000000000', {
      as: anna,
    });

    expect(response.status).toBe(404);
  });
});
