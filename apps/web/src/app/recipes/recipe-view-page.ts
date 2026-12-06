import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { formatAmount, type Recipe, totalTime } from '@recipe-manager/recipe-model';
import { timeTranslation } from './time-translation';

/** One Recipe of the Collection, for reading. Route: `/recipes/:id`. */
@Component({
  selector: 'app-recipe-view-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  styleUrl: './recipe-view-page.css',
  templateUrl: './recipe-view-page.html',
})
export class RecipeViewPage {
  /** From the route. */
  readonly id = input.required<string>();

  protected readonly recipeResource = httpResource<Recipe>(
    () => `/api/recipes/${encodeURIComponent(this.id())}`,
  );

  /** The times the Recipe gives, with the Total Time falling back to Prep Time + Cook Time. */
  protected readonly times = computed(() => {
    if (!this.recipeResource.hasValue()) return [];
    const recipe = this.recipeResource.value();
    const times = [
      ['recipe.view.prep', recipe.prepMinutes],
      ['recipe.view.cook', recipe.cookMinutes],
      ['recipe.view.total', totalTime(recipe)],
    ] as const;
    return times.flatMap(([label, minutes]) =>
      minutes === undefined ? [] : [{ label, translation: timeTranslation(minutes) }],
    );
  });

  protected readonly notFound = computed(() => {
    const error = this.recipeResource.error() as { status?: number } | undefined;
    return error?.status === 404;
  });

  protected readonly formatAmount = formatAmount;

  protected hostOf(url: string): string {
    return new URL(url).hostname;
  }
}
