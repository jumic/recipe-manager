import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, type RouterStateSnapshot } from '@angular/router';
import { provideAuth } from 'angular-auth-oidc-client';
import { isObservable, lastValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { provideUiLanguage, type UiLanguage, UiLanguageService } from '../ui-language/ui-language';
import { signedInGuard } from './signed-in.guard';

const loginDomainUrl = 'https://recipes.auth.eu-central-1.amazoncognito.com';
const authority = 'https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_pool';

/** Stands in for the page, so the sign-in redirect is recorded instead of followed. */
function pageRecordingRedirects() {
  const location = { href: 'http://localhost/' };
  const page = new Proxy(document, {
    get: (real, property): unknown =>
      property === 'location' ? location : Reflect.get(real, property),
  });
  return { page, location };
}

/** A visit before this one, in which the Member chose `uiLanguage` in Settings. */
async function chooseInEarlierVisit(uiLanguage: UiLanguage) {
  TestBed.configureTestingModule({ providers: [provideUiLanguage()] });
  await TestBed.inject(ApplicationInitStatus).donePromise;
  await TestBed.inject(UiLanguageService).choose(uiLanguage);
  TestBed.resetTestingModule();
}

async function visitSignedOut(path: string): Promise<URL> {
  const { page, location } = pageRecordingRedirects();
  TestBed.configureTestingModule({
    providers: [
      { provide: DOCUMENT, useValue: page },
      provideHttpClient(),
      provideHttpClientTesting(),
      provideUiLanguage(),
      provideAuth({
        config: {
          authority,
          clientId: 'web-client',
          redirectUrl: 'http://localhost/',
          responseType: 'code',
          scope: 'openid email',
          authWellknownEndpoints: {
            issuer: authority,
            authorizationEndpoint: `${loginDomainUrl}/oauth2/authorize`,
          },
        },
      }),
    ],
  });
  await TestBed.inject(ApplicationInitStatus).donePromise;

  const allowed = TestBed.runInInjectionContext(() =>
    signedInGuard(new ActivatedRouteSnapshot(), { url: path } as RouterStateSnapshot),
  );
  expect(isObservable(allowed) ? await lastValueFrom(allowed) : allowed).toBe(false);
  // Cognito's discovery document; the endpoints configured above take precedence.
  TestBed.inject(HttpTestingController)
    .expectOne(`${authority}/.well-known/openid-configuration`)
    .flush({ issuer: authority });

  await vi.waitFor(() => expect(location.href).toContain(loginDomainUrl));
  return new URL(location.href);
}

describe('signedInGuard', () => {
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows managed login in German to a Member whose UI Language is German', async () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('de-DE');

    const signIn = await visitSignedOut('/settings');

    expect(signIn.pathname).toBe('/oauth2/authorize');
    expect(signIn.searchParams.get('lang')).toBe('de');
  });

  it('shows managed login in the UI Language a Member chose in Settings', async () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('de-DE');
    await chooseInEarlierVisit('en');

    const signIn = await visitSignedOut('/settings');

    expect(TestBed.inject(UiLanguageService).current()).toBe('en');
    expect(signIn.searchParams.get('lang')).toBe('en');
  });
});
