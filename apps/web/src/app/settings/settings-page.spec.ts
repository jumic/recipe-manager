import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Member } from '@recipe-manager/recipe-model';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { renderPage, textOf } from '../../testing/render-page';
import type { UiLanguage } from '../ui-language/ui-language';
import { SettingsPage } from './settings-page';

const anna: Member = { id: '7f3c-member', email: 'anna@example.com' };

/** Opens Settings; the API answers who is signed in with `me`, or fails. */
async function openSettings(uiLanguage: UiLanguage, me: Member | 'error' = anna) {
  const oidc = {
    revokeRefreshToken: vi.fn(() => of(null)),
    logoff: vi.fn(() => of(null)),
  };
  const fixture = await renderPage(SettingsPage, {
    uiLanguage,
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: OidcSecurityService, useValue: oidc },
    ],
  });
  const request = TestBed.inject(HttpTestingController).expectOne('/api/me');
  if (me === 'error') request.flush(null, { status: 500, statusText: 'Server Error' });
  else request.flush(me);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const button = (label: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === label);
  return { fixture, oidc, button };
}

describe('SettingsPage', () => {
  afterEach(() => localStorage.clear());

  it.each([
    ['en', 'Settings', 'Signed in as anna@example.com', 'UI Language', 'Sign out'],
    ['de', 'Einstellungen', 'Angemeldet als anna@example.com', 'Sprache der App', 'Abmelden'],
  ] as const)(
    'is labelled in the UI Language %s',
    async (uiLanguage, heading, signedInAs, languageLabel, signOut) => {
      const { fixture, button } = await openSettings(uiLanguage);

      expect(textOf(fixture, 'h2')).toBe(heading);
      expect(textOf(fixture, '[data-testid="signed-in-as"]')).toBe(signedInAs);
      expect(textOf(fixture, '#ui-language-label')).toBe(languageLabel);
      expect(button(signOut)).toBeDefined();
    },
  );

  it('relabels the page at once when a Member chooses German', async () => {
    const { fixture, button } = await openSettings('en');

    button('Deutsch')!.click();
    await fixture.whenStable();

    expect(textOf(fixture, 'h2')).toBe('Einstellungen');
    expect(button('Deutsch')!.getAttribute('aria-checked')).toBe('true');
    expect(button('English')!.getAttribute('aria-checked')).toBe('false');
  });

  it('offers each UI Language under its own name, whatever the current one', async () => {
    const { button } = await openSettings('de');

    expect(button('English')).toBeDefined();
    expect(button('Deutsch')!.getAttribute('aria-checked')).toBe('true');
  });

  it('signs the Member out of the app and of managed login', async () => {
    const { button, oidc } = await openSettings('en');

    button('Sign out')!.click();

    expect(oidc.revokeRefreshToken).toHaveBeenCalledOnce();
    expect(oidc.logoff).toHaveBeenCalledOnce();
  });

  it('still signs out when the refresh token cannot be revoked', async () => {
    const { button, oidc } = await openSettings('en');
    oidc.revokeRefreshToken.mockReturnValue(throwError(() => new Error('revoke failed')));

    button('Sign out')!.click();

    expect(oidc.logoff).toHaveBeenCalledOnce();
  });

  it('says so when it cannot find out who is signed in', async () => {
    const { fixture } = await openSettings('de', 'error');

    expect(textOf(fixture, '[role="alert"]')).toBe(
      'Konnte nicht herausfinden, wer angemeldet ist. Bitte lade die Seite neu.',
    );
  });
});
