import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Recipe } from '@recipe-manager/recipe-model';
import { renderPage, textOf, textsOf } from '../../testing/render-page';
import type { UiLanguage } from '../ui-language/ui-language';
import { RecipeViewPage } from './recipe-view-page';

const lasagne: Recipe = {
  id: '3c1f-lasagne',
  version: 1,
  createdAt: '2026-12-06T10:00:00.000Z',
  updatedAt: '2026-12-06T10:00:00.000Z',
  title: 'Lasagne',
  servings: 4,
  prepMinutes: 30,
  cookMinutes: 45,
  recipeLanguage: 'de',
  tags: ['Pasta', 'Ofen'],
  note: 'Am Vortag zubereiten.',
  sourceUrl: 'https://www.example.com/rezepte/lasagne',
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

/** Each fact as "label: value", e.g. "Servings: 4". */
function facts(fixture: Awaited<ReturnType<typeof openRecipe>>): string[] {
  const page = fixture.nativeElement as HTMLElement;
  return [...page.querySelectorAll('.facts > div')].map(
    (fact) =>
      `${fact.querySelector('dt')?.textContent?.trim()}: ${fact.querySelector('dd')?.textContent?.trim()}`,
  );
}

/** Opens a Recipe; the API answers with `recipe` or the given error status. */
async function openRecipe(uiLanguage: UiLanguage, recipe: Recipe | 404 | 500 = lasagne) {
  const id = typeof recipe === 'number' ? 'missing' : recipe.id;
  const fixture = await renderPage(RecipeViewPage, {
    uiLanguage,
    inputs: { id },
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const request = TestBed.inject(HttpTestingController).expectOne(`/api/recipes/${id}`);
  if (typeof recipe === 'number') request.flush(null, { status: recipe, statusText: 'Error' });
  else request.flush(recipe);
  await fixture.whenStable();
  return fixture;
}

describe('RecipeViewPage', () => {
  afterEach(() => localStorage.clear());

  it('shows the title, Servings, times and Tags', async () => {
    const fixture = await openRecipe('en');

    expect(textOf(fixture, 'h2')).toBe('Lasagne');
    expect(facts(fixture)).toEqual([
      'Servings: 4',
      'Prep Time: 30 min',
      'Cook Time: 45 min',
      'Total Time: 1 h 15 min',
    ]);
    expect(textsOf(fixture, '.tags li')).toEqual(['Pasta', 'Ofen']);
  });

  it('labels the facts in the UI Language', async () => {
    const fixture = await openRecipe('de');

    expect(facts(fixture)).toEqual([
      'Portionen: 4',
      'Vorbereitungszeit: 30 Min.',
      'Garzeit: 45 Min.',
      'Gesamtzeit: 1 Std. 15 Min.',
    ]);
  });

  it('shows the Total Time the Recipe gives over Prep Time + Cook Time', async () => {
    const fixture = await openRecipe('en', { ...lasagne, totalMinutes: 120 });

    expect(facts(fixture)).toContain('Total Time: 2 h');
  });

  it('leaves out the times the Recipe does not give', async () => {
    const fixture = await openRecipe('en', {
      ...lasagne,
      prepMinutes: undefined,
      cookMinutes: undefined,
    });

    expect(facts(fixture)).toEqual(['Servings: 4']);
  });

  it('shows the Ingredient Groups with their headings and tidy amounts', async () => {
    const fixture = await openRecipe('en');

    expect(textsOf(fixture, '.ingredient-group h4')).toEqual(['zum Überbacken']);
    expect(textsOf(fixture, '.ingredient-group li')).toEqual([
      '½ Bund Basilikum',
      '1–2 Knoblauchzehen',
      'Basilikum, zum Garnieren',
      '200 g Mozzarella',
    ]);
  });

  it('numbers the Steps and keeps their line breaks', async () => {
    const fixture = await openRecipe('en');

    const steps = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
      'ol.steps li',
    );
    expect([...steps].map((step) => step.textContent?.trim())).toEqual([
      'Hackfleisch anbraten.',
      'Schichten.\nIm Ofen backen.',
    ]);
  });

  it('shows the Note and links the Source URL', async () => {
    const fixture = await openRecipe('en');

    expect(textOf(fixture, '.note')).toBe('Am Vortag zubereiten.');
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      'a.source',
    )!;
    expect(link.href).toBe('https://www.example.com/rezepte/lasagne');
    expect(link.textContent?.trim()).toBe('www.example.com');
    expect(link.rel).toBe('noopener noreferrer');
  });

  it('marks the Recipe content with its Recipe Language, not the UI Language', async () => {
    const fixture = await openRecipe('en');

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector<HTMLElement>('h2')!.lang).toBe('de');
    expect(page.querySelector<HTMLElement>('ol.steps')!.lang).toBe('de');
  });

  it.each([
    [404, 'This Recipe is not in the Collection.'],
    [500, "Couldn't load the Recipe. Please reload the page."],
  ] as const)('says so when the API answers %s', async (status, message) => {
    const fixture = await openRecipe('en', status);

    expect(textOf(fixture, '[role="alert"]')).toBe(message);
  });
});
