import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

/** The Collection's Recipes. Empty until Recipes can be added. */
@Component({
  selector: 'app-recipe-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  template: `
    <ng-container *transloco="let t">
      <h2>{{ t('recipes.title') }}</h2>
      <p>{{ t('recipes.empty') }}</p>
    </ng-container>
  `,
})
export class RecipeListPage {}
