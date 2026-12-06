import { HttpClient, type HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { type FieldIssue, parseRecipeInput, type Recipe } from '@recipe-manager/recipe-model';
import { UiLanguageService } from '../ui-language/ui-language';
import {
  ingredientForm,
  ingredientGroupForm,
  type IngredientGroupForm,
  issueKey,
  recipeForm,
  showIssues,
  toRecipeInput,
} from './recipe-form';
import { recipeLanguageOptions } from './recipe-languages';

/** The form for a new Recipe. Route: `/recipes/new`. */
@Component({
  selector: 'app-recipe-edit-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatIconButton,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
    RouterLink,
    TranslocoDirective,
  ],
  styleUrl: './recipe-edit-page.css',
  templateUrl: './recipe-edit-page.html',
})
export class RecipeEditPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly uiLanguage = inject(UiLanguageService);

  protected readonly form = recipeForm(this.fb, this.uiLanguage.current());
  protected readonly groups = this.form.controls.ingredientGroups;
  protected readonly steps = this.form.controls.steps;
  protected readonly times = ['prepMinutes', 'cookMinutes', 'totalMinutes'] as const;
  protected readonly recipeLanguages = computed(() =>
    recipeLanguageOptions(this.uiLanguage.current()),
  );
  protected readonly saving = signal(false);
  /** Why the last save did not go through. */
  protected readonly problem = signal<'invalid' | 'saveFailed' | undefined>(undefined);
  protected readonly issueKey = issueKey;

  protected addIngredientGroup(): void {
    this.groups.push(ingredientGroupForm(this.fb));
  }

  protected addIngredient(group: IngredientGroupForm): void {
    group.controls.ingredients.push(ingredientForm(this.fb));
  }

  protected addStep(): void {
    this.steps.push(this.fb.control(''));
  }

  protected save(): void {
    if (this.saving()) return;
    this.problem.set(undefined);
    const result = parseRecipeInput(toRecipeInput(this.form.getRawValue()));
    if (!result.success) {
      this.reject(result.issues);
      return;
    }
    this.saving.set(true);
    this.http.post<Recipe>('/api/recipes', result.recipe).subscribe({
      next: (recipe) => void this.router.navigate(['/recipes', recipe.id]),
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        const issues =
          error.status === 400 && (error.error as { issues?: FieldIssue[] } | null)?.issues;
        if (issues) this.reject(issues);
        else this.problem.set('saveFailed');
      },
    });
  }

  private reject(issues: readonly FieldIssue[]): void {
    showIssues(this.form, issues);
    this.problem.set('invalid');
  }
}
