import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { provideMemberAuth } from './auth/auth.config';
import { idTokenInterceptor } from './auth/id-token.interceptor';
import { provideUiLanguage } from './ui-language/ui-language';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([idTokenInterceptor])),
    provideUiLanguage(),
    provideMemberAuth(),
    provideRouter(routes, withComponentInputBinding()),
  ],
};
