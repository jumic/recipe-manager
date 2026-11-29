import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideMemberAuth } from './auth/auth.config';
import { idTokenInterceptor } from './auth/id-token.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([idTokenInterceptor])),
    provideMemberAuth(),
    provideRouter(routes),
  ],
};
