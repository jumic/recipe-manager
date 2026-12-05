import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIcon, MatIconRegistry } from '@angular/material/icon';
import { MatToolbar } from '@angular/material/toolbar';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { navIcons } from './nav-icons';

/** The shell every screen lives in: app bar, navigation and the current page. */
@Component({
  imports: [MatIcon, MatToolbar, RouterLink, RouterLinkActive, RouterOutlet, TranslocoDirective],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly destinations = [
    { path: '/recipes', icon: 'recipes', label: 'nav.recipes' },
    { path: '/import', icon: 'import', label: 'nav.import' },
    { path: '/settings', icon: 'settings', label: 'nav.settings' },
  ] as const;

  constructor() {
    const registry = inject(MatIconRegistry);
    const sanitizer = inject(DomSanitizer);
    for (const [name, svg] of Object.entries(navIcons)) {
      // Trusted: the icons are constants in this app's own source.
      registry.addSvgIconLiteral(name, sanitizer.bypassSecurityTrustHtml(svg));
    }
  }
}
