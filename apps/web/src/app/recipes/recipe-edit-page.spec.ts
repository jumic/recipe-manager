import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { RecipeInput } from '@recipe-manager/recipe-model';
import { vi } from 'vitest';
import { renderPage, textOf } from '../../testing/render-page';
import type { UiLanguage } from '../ui-language/ui-language';
import { RecipeEditPage } from './recipe-edit-page';

/** Opens the form for a new Recipe, with helpers that act as a Member would. */
async function openNewRecipe(uiLanguage: UiLanguage = 'en') {
  const fixture = await renderPage(RecipeEditPage, {
    uiLanguage,
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  await fixture.whenStable();
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const http = TestBed.inject(HttpTestingController);
  const page = fixture.nativeElement as HTMLElement;

  /** The `n`th form field labelled `label`, e.g. the second "Amount". */
  const formField = (label: string, n = 0) => {
    const fields = [...page.querySelectorAll('mat-form-field')].filter(
      (f) => f.querySelector('mat-label')?.textContent?.trim() === label,
    );
    const field = fields[n];
    if (!field) throw new Error(`no form field "${label}" #${n}`);
    return field;
  };
  const control = (label: string, n = 0) =>
    formField(label, n).querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      'input, textarea, select',
    )!;
  const buttons = (label: string) =>
    [...page.querySelectorAll('button')].filter(
      (b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === label,
    );

  return {
    fixture,
    http,
    navigate,
    page,
    control,
    async fill(label: string, value: string, n = 0) {
      const input = control(label, n);
      input.value = value;
      input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    },
    async click(label: string, n = 0) {
      const button = buttons(label)[n];
      if (!button) throw new Error(`no button "${label}" #${n}`);
      button.click();
      await fixture.whenStable();
    },
    count: (label: string) =>
      [...page.querySelectorAll('mat-label')].filter((l) => l.textContent?.trim() === label).length,
    errorOf: (label: string, n = 0) =>
      formField(label, n).querySelector('mat-error')?.textContent?.trim(),
    async save() {
      page.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    },
  };
}

type Form = Awaited<ReturnType<typeof openNewRecipe>>;

/** Enters a Recipe the API accepts: one Ingredient, one Step. */
async function fillMinimalRecipe(form: Form) {
  await form.fill('Title', 'Pesto');
  await form.fill('Servings', '2');
  await form.fill('Name', 'Basilikum');
  await form.fill('Step 1', 'Alles mixen.');
}

describe('RecipeEditPage, creating a Recipe', () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.clear();
  });

  it('saves a Recipe with two Ingredient Groups and opens it', async () => {
    const form = await openNewRecipe('de');

    await form.fill('Titel', 'Lasagne');
    await form.fill('Portionen', '4');
    await form.fill('Vorbereitungszeit (Min.)', '30');
    await form.fill('Garzeit (Min.)', '45');
    await form.fill('Tags', 'Pasta, Ofen');
    await form.fill('Menge', '1/2');
    await form.fill('Einheit', 'Bund');
    await form.fill('Name', 'Basilikum');
    await form.click('Zutat hinzufügen');
    await form.fill('Menge', '1–2', 1);
    await form.fill('Name', 'Knoblauchzehen', 1);
    await form.click('Zutat hinzufügen');
    await form.fill('Name', 'Basilikum', 2);
    await form.fill('Anmerkung', 'zum Garnieren', 2);
    await form.click('Zutatengruppe hinzufügen');
    await form.fill('Überschrift (optional)', 'zum Überbacken', 1);
    await form.fill('Menge', '200', 3);
    await form.fill('Einheit', 'g', 3);
    await form.fill('Name', 'Mozzarella', 3);
    await form.fill('Schritt 1', 'Hackfleisch anbraten.');
    await form.click('Schritt hinzufügen');
    await form.fill('Schritt 2', 'Schichten.\nIm Ofen backen.');
    await form.fill('Notiz', 'Am Vortag zubereiten.');
    await form.fill('Quell-URL', 'https://example.com/lasagne');
    await form.save();

    const request = form.http.expectOne({ method: 'POST', url: '/api/recipes' });
    expect(request.request.body).toEqual({
      title: 'Lasagne',
      servings: 4,
      prepMinutes: 30,
      cookMinutes: 45,
      recipeLanguage: 'de',
      tags: ['Pasta', 'Ofen'],
      note: 'Am Vortag zubereiten.',
      sourceUrl: 'https://example.com/lasagne',
      ingredientGroups: [
        {
          ingredients: [
            { amount: 0.5, unit: 'Bund', name: 'Basilikum' },
            { amount: 1, amountMax: 2, name: 'Knoblauchzehen' },
            { name: 'Basilikum', remark: 'zum Garnieren' },
          ],
        },
        {
          heading: 'zum Überbacken',
          ingredients: [{ amount: 200, unit: 'g', name: 'Mozzarella' }],
        },
      ],
      steps: ['Hackfleisch anbraten.', 'Schichten.\nIm Ofen backen.'],
    } satisfies RecipeInput);
    request.flush({ ...(request.request.body as RecipeInput), id: '3c1f-lasagne', version: 1 });
    await form.fixture.whenStable();

    expect(form.navigate).toHaveBeenCalledWith(['/recipes', '3c1f-lasagne']);
  });

  it.each(['en', 'de'] as const)(
    'writes the Recipe in the UI Language %s unless the Member chooses another',
    async (uiLanguage) => {
      const form = await openNewRecipe(uiLanguage);
      const label = uiLanguage === 'en' ? 'Recipe Language' : 'Sprache des Rezepts';

      expect(form.control(label).value).toBe(uiLanguage);
      await form.fill(label, 'it');
      expect(form.control(label).value).toBe('it');
    },
  );

  it('offers each Recipe Language by its name in the UI Language', async () => {
    const form = await openNewRecipe('de');

    const options = [...(form.control('Sprache des Rezepts') as HTMLSelectElement).options];
    expect(options.find((o) => o.value === 'en')?.textContent?.trim()).toBe('Englisch');
  });

  it('adds and removes Ingredients, Ingredient Groups and Steps', async () => {
    const form = await openNewRecipe();
    expect([form.count('Name'), form.count('Heading (optional)'), form.count('Step 1')]).toEqual([
      1, 1, 1,
    ]);

    await form.click('Add Ingredient');
    await form.click('Add Ingredient Group');
    await form.click('Add Step');
    expect(form.count('Name')).toBe(3);
    expect(form.count('Heading (optional)')).toBe(2);
    expect(form.count('Step 2')).toBe(1);

    await form.fill('Name', 'Salz', 1);
    await form.click('Remove Ingredient', 0);
    await form.click('Remove Ingredient Group', 1);
    await form.click('Remove Step', 1);
    expect(form.count('Name')).toBe(1);
    expect(form.control('Name').value).toBe('Salz');
    expect(form.count('Heading (optional)')).toBe(1);
    expect(form.count('Step 2')).toBe(0);
  });

  it('shows what to correct and sends nothing while the Recipe is invalid', async () => {
    const form = await openNewRecipe();

    await form.fill('Amount', 'etwas');
    await form.fill('Source URL', 'example');
    await form.save();

    form.http.expectNone('/api/recipes');
    expect(textOf(form.fixture, '[role="alert"]')).toBe('Please correct the marked fields.');
    expect(form.errorOf('Title')).toBe('Please fill this in.');
    expect(form.errorOf('Servings')).toBe('A whole number from 1.');
    expect(form.errorOf('Amount')).toBe('An amount such as 2, 1/2 or 1–2.');
    expect(form.errorOf('Name')).toBe('Please fill this in.');
    expect(form.errorOf('Source URL')).toBe('A web address starting with https://.');
  });

  it('says so when an Ingredient Group has no Ingredients left', async () => {
    const form = await openNewRecipe();
    await fillMinimalRecipe(form);

    await form.click('Remove Ingredient');
    await form.save();

    form.http.expectNone('/api/recipes');
    expect(textOf(form.fixture, '.ingredient-group [role="alert"]')).toBe(
      'Add at least one Ingredient.',
    );
  });

  it('shows the field errors the API rejects the Recipe with', async () => {
    const form = await openNewRecipe();
    await fillMinimalRecipe(form);

    await form.save();
    form.http.expectOne('/api/recipes').flush(
      {
        message: 'The Recipe is invalid.',
        issues: [{ path: ['ingredientGroups', 0, 'ingredients', 0, 'name'], message: 'tooLong' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await form.fixture.whenStable();

    expect(form.errorOf('Name')).toBe('Too long.');
    expect(form.navigate).not.toHaveBeenCalled();
  });

  it('shows an issue with one Tag on the Tags field', async () => {
    const form = await openNewRecipe();
    await fillMinimalRecipe(form);
    await form.fill('Tags', 'Pasta, Ofen');

    await form.save();
    form.http
      .expectOne('/api/recipes')
      .flush(
        { message: 'The Recipe is invalid.', issues: [{ path: ['tags', 1], message: 'tooLong' }] },
        { status: 400, statusText: 'Bad Request' },
      );
    await form.fixture.whenStable();

    expect(form.errorOf('Tags')).toBe('Too long.');
  });

  it('keeps the input and says so when saving fails', async () => {
    const form = await openNewRecipe('de');
    await form.fill('Titel', 'Pesto');
    await form.fill('Portionen', '2');
    await form.fill('Name', 'Basilikum');
    await form.fill('Schritt 1', 'Alles mixen.');

    await form.save();
    form.http
      .expectOne('/api/recipes')
      .flush(null, { status: 500, statusText: 'Internal Server Error' });
    await form.fixture.whenStable();

    expect(textOf(form.fixture, '[role="alert"]')).toBe(
      'Das Rezept konnte nicht gespeichert werden. Bitte versuche es noch einmal.',
    );
    expect(form.control('Titel').value).toBe('Pesto');
  });
});
