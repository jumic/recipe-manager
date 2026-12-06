import type { UiLanguage } from '../ui-language/ui-language';

/** The Recipe Languages a Member can choose from (ISO 639-1). */
const offered = [
  'cs',
  'da',
  'de',
  'el',
  'en',
  'es',
  'fi',
  'fr',
  'hu',
  'it',
  'ja',
  'ko',
  'nl',
  'no',
  'pl',
  'pt',
  'sv',
  'tr',
  'zh',
];

/** The Recipe Languages to offer, each named in the UI Language and sorted by that name. */
export function recipeLanguageOptions(uiLanguage: UiLanguage): { code: string; name: string }[] {
  const names = new Intl.DisplayNames([uiLanguage], { type: 'language' });
  return offered
    .map((code) => ({ code, name: names.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name, uiLanguage));
}
