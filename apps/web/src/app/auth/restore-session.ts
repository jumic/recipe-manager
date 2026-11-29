import { OidcSecurityService } from 'angular-auth-oidc-client';
import { catchError, type Observable, of, switchMap, take } from 'rxjs';

/**
 * Runs before the app starts: completes a sign-in coming back from managed
 * login, or signs the Member in from storage. Expired tokens are renewed with
 * the refresh token, so a Member stays signed in for its 30 days instead of
 * the ID token's one hour. Never fails: without a session, the route guard
 * sends the Member to managed login.
 */
export function restoreSession(oidc: OidcSecurityService): Observable<unknown> {
  return oidc.checkAuth().pipe(
    switchMap(({ isAuthenticated }) =>
      isAuthenticated
        ? of(null)
        : oidc.getRefreshToken().pipe(
            take(1),
            switchMap((refreshToken) => (refreshToken ? oidc.forceRefreshSession() : of(null))),
          ),
    ),
    catchError(() => of(null)),
  );
}
