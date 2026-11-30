import { globSync, readFileSync } from 'node:fs';
import de from './i18n/de.json';
import en from './i18n/en.json';

type Translations = { [key: string]: string | Translations };

/** Every key of a translation file, as `nav.settings`, with its text. */
function entries(translations: Translations, prefix = ''): [string, string][] {
  return Object.entries(translations).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : entries(value, `${prefix}${key}.`),
  );
}

/**
 * Every string in the app's own source that looks like a translation key,
 * e.g. `t('settings.title')` or `label: 'nav.recipes'`.
 */
function keysInSource(): string[] {
  const files = globSync('src/app/**/*.{ts,html}', { exclude: (f) => f.endsWith('.spec.ts') });
  return files.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/'([a-z]\w*(?:\.[a-zA-Z]\w*)+)'/g)].map(
      (match) => match[1],
    ),
  );
}

describe('translations', () => {
  const languages = { en: entries(en), de: entries(de) };

  it.each(Object.entries(languages))('%s has a text for every key', (_language, texts) => {
    expect(texts.filter(([, text]) => text.trim() === '')).toEqual([]);
  });

  it('has the same keys in English and German', () => {
    const keys = (texts: [string, string][]) => texts.map(([key]) => key).sort();
    expect(keys(languages.de)).toEqual(keys(languages.en));
  });

  it('has every key the app uses', () => {
    const used = keysInSource();
    const known = new Set(languages.en.map(([key]) => key));

    expect(used.length).toBeGreaterThan(10);
    expect(used.filter((key) => !known.has(key))).toEqual([]);
  });
});
