import type { OidcSecurityService } from 'angular-auth-oidc-client';
import { catchError, type Observable, of, switchMap } from 'rxjs';

/**
 * Revokes the refresh token, then ends the managed login session too. Not
 * `logoffAndRevokeTokens()`: Cognito can't revoke access tokens, and that
 * error would stop the sign-out halfway.
 */
export function signOut(oidc: OidcSecurityService): Observable<unknown> {
  return oidc.revokeRefreshToken().pipe(
    catchError(() => of(null)),
    switchMap(() => oidc.logoff()),
  );
}
