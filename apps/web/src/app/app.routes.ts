import type { Routes } from '@angular/router';
import { signedInGuard } from './auth/signed-in.guard';

export const routes: Routes = [
  {
    path: '',
    // Not signed in: the guard sends the Member to managed login and back here.
    canActivate: [signedInGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'recipes' },
      {
        path: 'recipes',
        loadComponent: () => import('./recipes/recipe-list-page').then((m) => m.RecipeListPage),
      },
      {
        path: 'import',
        loadComponent: () => import('./import/import-page').then((m) => m.ImportPage),
      },
      {
        path: 'settings',
        loadComponent: () => import('./settings/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
