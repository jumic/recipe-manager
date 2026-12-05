import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { vi } from 'vitest';
import { provideUiLanguage, UiLanguageService } from './ui-language';

async function startApp(browserLanguage: string) {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(browserLanguage);
  TestBed.configureTestingModule({ providers: [provideUiLanguage()] });
  await TestBed.inject(ApplicationInitStatus).donePromise;
  return {
    uiLanguage: TestBed.inject(UiLanguageService),
    translate: (key: string) => TestBed.inject(TranslocoService).translate(key),
  };
}

describe('UiLanguageService', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows the UI in German for a German browser', async () => {
    const { uiLanguage, translate } = await startApp('de-DE');

    expect(uiLanguage.current()).toBe('de');
    expect(translate('nav.settings')).toBe('Einstellungen');
    expect(document.documentElement.lang).toBe('de');
  });

  it.each(['en-US', 'fr-FR', 'nl'])('shows the UI in English for a %s browser', async (browser) => {
    const { uiLanguage, translate } = await startApp(browser);

    expect(uiLanguage.current()).toBe('en');
    expect(translate('nav.settings')).toBe('Settings');
    expect(document.documentElement.lang).toBe('en');
  });

  it('switches every label at once when a Member chooses another UI Language', async () => {
    const { uiLanguage, translate } = await startApp('en-US');

    await uiLanguage.choose('de');

    expect(uiLanguage.current()).toBe('de');
    expect(translate('nav.settings')).toBe('Einstellungen');
    expect(document.documentElement.lang).toBe('de');
  });

  it("remembers a Member's choice over the browser's language after a reload", async () => {
    const first = await startApp('de-DE');
    await first.uiLanguage.choose('en');

    TestBed.resetTestingModule();
    const { uiLanguage, translate } = await startApp('de-DE');

    expect(uiLanguage.current()).toBe('en');
    expect(translate('nav.settings')).toBe('Settings');
  });
});
