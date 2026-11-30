import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

/** Import of a Recipe from a web page's URL. Not built yet. */
@Component({
  selector: 'app-import-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  template: `
    <ng-container *transloco="let t">
      <h2>{{ t('import.title') }}</h2>
      <p>{{ t('import.comingSoon') }}</p>
    </ng-container>
  `,
})
export class ImportPage {}
