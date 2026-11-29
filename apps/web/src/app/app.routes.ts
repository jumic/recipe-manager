import type { Routes } from '@angular/router';
import { autoLoginPartialRoutesGuard } from 'angular-auth-oidc-client';
import { MemberPage } from './member/member-page';

export const routes: Routes = [
  // Not signed in: the guard sends the Member to managed login and back here.
  { path: '', component: MemberPage, canActivate: [autoLoginPartialRoutesGuard] },
  { path: '**', redirectTo: '' },
];
