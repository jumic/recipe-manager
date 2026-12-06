import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

/** The Collection's Recipes. Lists none yet; a Member can create one. */
@Component({
  selector: 'app-recipe-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButton, RouterLink, TranslocoDirective],
  template: `
    <ng-container *transloco="let t">
      <h2>{{ t('recipes.title') }}</h2>
      <p>{{ t('recipes.empty') }}</p>
      <a matButton="filled" routerLink="/recipes/new">{{ t('recipe.form.newTitle') }}</a>
    </ng-container>
  `,
})
export class RecipeListPage {}
