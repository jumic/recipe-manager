import { provideRouter } from '@angular/router';
import { renderPage, textOf } from '../testing/render-page';
import { App } from './app';

describe('App', () => {
  afterEach(() => localStorage.clear());

  it.each([
    ['en', 'Recipe Manager', ['Recipes /recipes', 'Import /import', 'Settings /settings']],
    [
      'de',
      'Recipe Manager',
      ['Rezepte /recipes', 'Importieren /import', 'Einstellungen /settings'],
    ],
  ] as const)('offers navigation in the UI Language %s', async (uiLanguage, title, links) => {
    const fixture = await renderPage(App, { uiLanguage, providers: [provideRouter([])] });
    await fixture.whenStable();

    const nav = (fixture.nativeElement as HTMLElement).querySelectorAll('nav a');
    expect(textOf(fixture, 'h1')).toBe(title);
    expect([...nav].map((a) => `${a.textContent?.trim()} ${a.getAttribute('href')}`)).toEqual(
      links,
    );
  });
});
