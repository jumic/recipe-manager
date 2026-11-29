import { HttpClient } from '@angular/common/http';
import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import {
  AbstractSecurityStorage,
  DefaultLocalStorageService,
  OidcSecurityService,
  type OpenIdConfiguration,
  provideAuth,
  StsConfigHttpLoader,
  StsConfigLoader,
} from 'angular-auth-oidc-client';
import { map } from 'rxjs';
import { restoreSession } from './restore-session';

/** `/config.json`, written by the CDK on every deploy (infra/cdk/lib/recipe-manager-stack.ts). */
interface DeployedConfig {
  /** Issuer of the user pool, `https://cognito-idp.<region>.amazonaws.com/<pool id>`. */
  readonly authority: string;
  readonly clientId: string;
  /** Managed login, `https://<prefix>.auth.<region>.amazoncognito.com`. */
  readonly loginDomainUrl: string;
}

function toOpenIdConfiguration(config: DeployedConfig, appUrl: string): OpenIdConfiguration {
  const { authority, clientId, loginDomainUrl } = config;
  return {
    authority,
    clientId,
    redirectUrl: appUrl,
    responseType: 'code',
    scope: 'openid email',
    // Cognito's endpoints are fixed paths, and its discovery document has no
    // end-session endpoint, so they are listed here instead of discovered.
    authWellknownEndpoints: {
      issuer: authority,
      jwksUri: `${authority}/.well-known/jwks.json`,
      authorizationEndpoint: `${loginDomainUrl}/oauth2/authorize`,
      tokenEndpoint: `${loginDomainUrl}/oauth2/token`,
      userInfoEndpoint: `${loginDomainUrl}/oauth2/userInfo`,
      revocationEndpoint: `${loginDomainUrl}/oauth2/revoke`,
      endSessionEndpoint: `${loginDomainUrl}/logout`,
    },
    customParamsEndSessionRequest: { client_id: clientId, logout_uri: appUrl },
    // Signed in for 30 days: the refresh token renews the ID and access tokens.
    // Cognito returns no new refresh token and no nonce on refresh, so the
    // first refresh token is kept for the whole 30 days.
    silentRenew: true,
    useRefreshToken: true,
    allowUnsafeReuseRefreshToken: true,
    ignoreNonceAfterRefresh: true,
    triggerRefreshWhenIdTokenExpired: true,
  };
}

/** Member sign-in through Cognito's managed login, configured from `/config.json`. */
export function provideMemberAuth(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAuth({
      loader: {
        provide: StsConfigLoader,
        useFactory: (http: HttpClient) =>
          new StsConfigHttpLoader(
            http
              .get<DeployedConfig>('/config.json')
              .pipe(map((config) => toOpenIdConfiguration(config, `${window.location.origin}/`))),
          ),
        deps: [HttpClient],
      },
    }),
    // The library's default, sessionStorage, would sign Members out with every
    // closed tab; localStorage keeps the 30-day refresh token across them.
    { provide: AbstractSecurityStorage, useClass: DefaultLocalStorageService },
    // Instead of the library's withAppInitializerAuthCheck(), which never uses
    // the refresh token and so signs Members out once the ID token expires.
    provideAppInitializer(() => restoreSession(inject(OidcSecurityService))),
  ]);
}
