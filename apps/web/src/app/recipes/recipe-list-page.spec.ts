import { provideRouter } from '@angular/router';
import { renderPage } from '../../testing/render-page';
import { RecipeListPage } from './recipe-list-page';

describe('RecipeListPage', () => {
  afterEach(() => localStorage.clear());

  it.each([
    ['en', 'New Recipe'],
    ['de', 'Neues Rezept'],
  ] as const)('offers to create a Recipe in the UI Language %s', async (uiLanguage, label) => {
    const fixture = await renderPage(RecipeListPage, {
      uiLanguage,
      providers: [provideRouter([])],
    });
    await fixture.whenStable();

    const link = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(link?.textContent?.trim()).toBe(label);
    expect(link?.getAttribute('href')).toBe('/recipes/new');
  });
});
