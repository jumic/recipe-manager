import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { catchError, map, of, switchMap } from 'rxjs';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly oidc = inject(OidcSecurityService);

  protected readonly title = 'Recipe Manager';
  protected readonly signedIn = toSignal(
    this.oidc.isAuthenticated$.pipe(map((result) => result.isAuthenticated)),
    { initialValue: false },
  );

  /**
   * Revokes the refresh token, then ends the managed login session too. Not
   * `logoffAndRevokeTokens()`: Cognito can't revoke access tokens, and that
   * error would stop the sign-out halfway.
   */
  protected signOut(): void {
    this.oidc
      .revokeRefreshToken()
      .pipe(
        catchError(() => of(null)),
        switchMap(() => this.oidc.logoff()),
      )
      .subscribe();
  }
}
