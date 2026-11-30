import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { TranslocoDirective } from '@jsverse/transloco';
import type { Member } from '@recipe-manager/recipe-model';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { signOut } from '../auth/sign-out';
import { UiLanguageService, uiLanguages } from '../ui-language/ui-language';

/** Who is signed in, the UI Language, and signing out. */
@Component({
  selector: 'app-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButton, MatButtonToggle, MatButtonToggleGroup, TranslocoDirective],
  styleUrl: './settings-page.css',
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  private readonly oidc = inject(OidcSecurityService);
  protected readonly uiLanguage = inject(UiLanguageService);
  protected readonly uiLanguages = uiLanguages;
  protected readonly member = httpResource<Member>(() => '/api/me');

  protected signOut(): void {
    signOut(this.oidc).subscribe();
  }
}
