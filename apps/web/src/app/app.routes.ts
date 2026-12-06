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
        path: 'recipes/new',
        loadComponent: () => import('./recipes/recipe-edit-page').then((m) => m.RecipeEditPage),
      },
      {
        // `id` reaches the page as an input (withComponentInputBinding).
        path: 'recipes/:id',
        loadComponent: () => import('./recipes/recipe-view-page').then((m) => m.RecipeViewPage),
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
