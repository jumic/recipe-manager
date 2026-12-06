import type { Type } from '@angular/core';
import { provideRouter } from '@angular/router';
import { renderPage, textOf } from '../testing/render-page';
import { ImportPage } from './import/import-page';
import { RecipeListPage } from './recipes/recipe-list-page';
import type { UiLanguage } from './ui-language/ui-language';

/** Pages that only say what is coming, until their features are built. */
describe('pages not built yet', () => {
  afterEach(() => localStorage.clear());

  it.each<[string, UiLanguage, Type<unknown>, string, string]>([
    ['Recipe list', 'en', RecipeListPage, 'Recipes', 'No Recipes yet.'],
    ['Recipe list', 'de', RecipeListPage, 'Rezepte', 'Noch keine Rezepte.'],
    [
      'Import',
      'en',
      ImportPage,
      'Import a Recipe',
      'Soon you can Import a Recipe here from its Source URL, and check it before you save it.',
    ],
    [
      'Import',
      'de',
      ImportPage,
      'Rezept importieren',
      'Bald kannst du hier ein Rezept über seine Quell-URL importieren und es vor dem Speichern prüfen.',
    ],
  ])('%s is labelled in the UI Language %s', async (_name, uiLanguage, page, heading, text) => {
    const fixture = await renderPage(page, { uiLanguage, providers: [provideRouter([])] });
    await fixture.whenStable();

    expect(textOf(fixture, 'h2')).toBe(heading);
    expect(textOf(fixture, 'p')).toBe(text);
  });
});
