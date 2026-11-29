import type { LoginResponse, OidcSecurityService } from 'angular-auth-oidc-client';
import { firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { restoreSession } from './restore-session';

function fakeOidc(options: { signedIn: boolean; refreshToken: string; refreshFails?: boolean }) {
  const response = (isAuthenticated: boolean) => of({ isAuthenticated } as LoginResponse);
  const forceRefreshSession = vi.fn(() =>
    options.refreshFails ? throwError(() => new Error('invalid_grant')) : response(true),
  );
  const oidc = {
    checkAuth: () => response(options.signedIn),
    getRefreshToken: () => of(options.refreshToken),
    forceRefreshSession,
  } as unknown as OidcSecurityService;
  return { oidc, forceRefreshSession };
}

describe('restoreSession', () => {
  it('keeps a valid session as it is', async () => {
    const { oidc, forceRefreshSession } = fakeOidc({
      signedIn: true,
      refreshToken: 'refresh-token',
    });

    await firstValueFrom(restoreSession(oidc));

    expect(forceRefreshSession).not.toHaveBeenCalled();
  });

  it('renews expired tokens with the refresh token instead of asking for the password', async () => {
    const { oidc, forceRefreshSession } = fakeOidc({
      signedIn: false,
      refreshToken: 'refresh-token',
    });

    await firstValueFrom(restoreSession(oidc));

    expect(forceRefreshSession).toHaveBeenCalledOnce();
  });

  it('leaves a Member without a refresh token to the sign-in redirect', async () => {
    const { oidc, forceRefreshSession } = fakeOidc({ signedIn: false, refreshToken: '' });

    await firstValueFrom(restoreSession(oidc));

    expect(forceRefreshSession).not.toHaveBeenCalled();
  });

  it('still lets the app start when the refresh token is no longer accepted', async () => {
    const { oidc } = fakeOidc({ signedIn: false, refreshToken: 'revoked', refreshFails: true });

    await expect(firstValueFrom(restoreSession(oidc))).resolves.toBeNull();
  });
});
