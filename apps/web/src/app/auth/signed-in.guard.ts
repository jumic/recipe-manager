import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, type CanActivateFn } from '@angular/router';
import { autoLoginPartialRoutesGuard } from 'angular-auth-oidc-client';
import { UiLanguageService } from '../ui-language/ui-language';

/**
 * Sends a Member who is not signed in to managed login, shown in the current
 * UI Language, and back to the page they asked for afterwards.
 */
export const signedInGuard: CanActivateFn = (route, state) => {
  // The library's guard sends a route's data as parameters of the sign-in
  // redirect; Cognito reads `lang` from them.
  const withLanguage = Object.assign(Object.create(route) as ActivatedRouteSnapshot, {
    data: { lang: inject(UiLanguageService).current() },
  });
  return autoLoginPartialRoutesGuard(withLanguage, state);
};
