import { DOCUMENT } from '@angular/common';
import {
  type EnvironmentProviders,
  inject,
  Injectable,
  isDevMode,
  makeEnvironmentProviders,
  provideAppInitializer,
  signal,
} from '@angular/core';
import {
  provideTransloco,
  type Translation,
  type TranslocoLoader,
  TranslocoService,
} from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

/** The languages the app's own labels and messages come in. Never a Recipe Language. */
export type UiLanguage = 'en' | 'de';

const translations: Record<UiLanguage, () => Promise<{ default: Translation }>> = {
  en: () => import('./i18n/en.json'),
  de: () => import('./i18n/de.json'),
};

/** Each UI Language under its own name, so a Member finds theirs in any UI Language. */
export const uiLanguages: readonly { code: UiLanguage; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
];

@Injectable()
class BundledTranslations implements TranslocoLoader {
  async getTranslation(language: string): Promise<Translation> {
    return (await translations[language as UiLanguage]()).default;
  }
}

/** A Member's choice in Settings, remembered per browser. */
const storageKey = 'uiLanguage';

function isUiLanguage(value: unknown): value is UiLanguage {
  return uiLanguages.some(({ code }) => code === value);
}

/** Storage may be unavailable, e.g. blocked site data: then nothing is remembered. */
function storage(window: Window | null): Storage | undefined {
  try {
    return window?.localStorage;
  } catch {
    return undefined;
  }
}

/**
 * The UI Language: a Member's choice once made in Settings, otherwise German
 * for a German browser and English for every other.
 */
@Injectable({ providedIn: 'root' })
export class UiLanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly storage = storage(this.document.defaultView);
  private readonly language = signal<UiLanguage>(this.initialLanguage());

  readonly current = this.language.asReadonly();

  /** Switches every label to `language` as soon as its translations are loaded. */
  async choose(language: UiLanguage): Promise<void> {
    this.language.set(language);
    try {
      this.storage?.setItem(storageKey, language);
    } catch {
      // Full or blocked storage: the choice lasts until the next reload.
    }
    await this.activate();
  }

  /**
   * Loads the current UI Language's translations, then shows every label in
   * it and marks the page with it (`<html lang>`). Run once before the app
   * starts, and on every choice.
   */
  async activate(): Promise<void> {
    const language = this.language();
    await firstValueFrom(this.transloco.load(language));
    this.transloco.setActiveLang(language);
    this.document.documentElement.lang = language;
  }

  private initialLanguage(): UiLanguage {
    const chosen = this.storage?.getItem(storageKey);
    if (isUiLanguage(chosen)) return chosen;
    const browserLanguage = this.document.defaultView?.navigator.language ?? '';
    return browserLanguage.toLowerCase().startsWith('de') ? 'de' : 'en';
  }
}

/** Transloco with the UI Language: translations ready before the first screen. */
export function provideUiLanguage(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTransloco({
      config: {
        availableLangs: uiLanguages.map(({ code }) => code),
        defaultLang: 'en',
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: BundledTranslations,
    }),
    provideAppInitializer(() => inject(UiLanguageService).activate()),
  ]);
}
