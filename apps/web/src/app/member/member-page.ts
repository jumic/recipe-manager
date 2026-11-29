import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import type { Member } from '@recipe-manager/recipe-model';

/** Shows who is signed in, as the API sees it. */
@Component({
  selector: 'app-member-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (member.hasValue()) {
      <p>
        Signed in as <strong data-testid="member-email">{{ member.value().email }}</strong>
      </p>
    } @else if (member.error()) {
      <p role="alert">Couldn't find out who is signed in. Please reload the page.</p>
    } @else {
      <p>Loading…</p>
    }
  `,
})
export class MemberPage {
  protected readonly member = httpResource<Member>(() => '/api/me');
}
