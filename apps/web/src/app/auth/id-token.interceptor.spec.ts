import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { of } from 'rxjs';
import { idTokenInterceptor } from './id-token.interceptor';

describe('idTokenInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([idTokenInterceptor])),
        provideHttpClientTesting(),
        { provide: OidcSecurityService, useValue: { getIdToken: () => of('id-token-of-anna') } },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it("sends the Member's ID token with requests to the API", () => {
    http.get('/api/me').subscribe();

    const request = backend.expectOne('/api/me').request;
    expect(request.headers.get('Authorization')).toBe('Bearer id-token-of-anna');
  });

  it.each([
    '/config.json',
    'https://cognito-idp.eu-central-1.amazonaws.com/pool/.well-known/jwks.json',
  ])('sends no token to %s', (url) => {
    http.get(url).subscribe();

    expect(backend.expectOne(url).request.headers.has('Authorization')).toBe(false);
  });
});
