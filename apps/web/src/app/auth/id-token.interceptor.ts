import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { switchMap, take } from 'rxjs';

/**
 * Sends the Member's ID token with every request to the app's own API. The API
 * reads the Member's e-mail from it; Cognito's access token carries none.
 */
export const idTokenInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) return next(req);

  return inject(OidcSecurityService)
    .getIdToken()
    .pipe(
      take(1),
      switchMap((token) =>
        next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req),
      ),
    );
};
