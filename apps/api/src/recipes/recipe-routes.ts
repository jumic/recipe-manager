import { parseRecipeInput } from '@recipe-manager/recipe-model';
import { Hono } from 'hono';
import type { Collection } from './collection.ts';

/** `/recipes`: creating and reading the Recipes of the shared Collection. */
export function recipeRoutes(collection: Collection) {
  return new Hono()
    .post('/', async (c) => {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ message: 'The body is not JSON.' }, 400);
      }
      const result = parseRecipeInput(body);
      if (!result.success) {
        return c.json({ message: 'The Recipe is invalid.', issues: result.issues }, 400);
      }
      const recipe = await collection.add(result.recipe);
      c.header('Location', `/api/recipes/${recipe.id}`);
      return c.json(recipe, 201);
    })
    .get('/:id', async (c) => {
      const recipe = await collection.get(c.req.param('id'));
      if (!recipe) return c.json({ message: 'No such Recipe.' }, 404);
      return c.json(recipe);
    });
}
