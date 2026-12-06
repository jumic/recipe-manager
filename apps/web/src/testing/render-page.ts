import {
  ApplicationInitStatus,
  type EnvironmentProviders,
  type Provider,
  type Type,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  provideUiLanguage,
  type UiLanguage,
  UiLanguageService,
} from '../app/ui-language/ui-language';

/**
 * Renders a page with the app's real translations in the given UI Language.
 * Not yet stable: answer the page's requests, then await `whenStable()`.
 */
export async function renderPage<T>(
  page: Type<T>,
  options: {
    uiLanguage: UiLanguage;
    providers?: (Provider | EnvironmentProviders)[];
    /** Inputs to set before the first render, e.g. a route parameter. */
    inputs?: Record<string, unknown>;
  },
): Promise<ComponentFixture<T>> {
  TestBed.configureTestingModule({
    imports: [page],
    providers: [provideUiLanguage(), ...(options.providers ?? [])],
  });
  await TestBed.inject(ApplicationInitStatus).donePromise;
  await TestBed.inject(UiLanguageService).choose(options.uiLanguage);
  const fixture = TestBed.createComponent(page);
  for (const [name, value] of Object.entries(options.inputs ?? {})) {
    fixture.componentRef.setInput(name, value);
  }
  fixture.detectChanges();
  return fixture;
}

/** The trimmed text of every element matching `selector`. */
export function textsOf(fixture: ComponentFixture<unknown>, selector: string): string[] {
  const elements = (fixture.nativeElement as HTMLElement).querySelectorAll(selector);
  return [...elements].map((element) => element.textContent?.replace(/\s+/g, ' ').trim() ?? '');
}

/** The trimmed text of the first element matching `selector`. */
export function textOf(fixture: ComponentFixture<unknown>, selector: string): string | undefined {
  const element = (fixture.nativeElement as HTMLElement).querySelector(selector);
  return element?.textContent?.replace(/\s+/g, ' ').trim();
}
