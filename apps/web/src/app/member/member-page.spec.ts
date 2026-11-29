import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Member } from '@recipe-manager/recipe-model';
import { MemberPage } from './member-page';

describe('MemberPage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MemberPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('shows the e-mail of the signed-in Member as the API knows it', async () => {
    const fixture = TestBed.createComponent(MemberPage);
    fixture.detectChanges();

    const member: Member = { id: '7f3c-member', email: 'anna@example.com' };
    TestBed.inject(HttpTestingController).expectOne('/api/me').flush(member);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('[data-testid="member-email"]')?.textContent?.trim()).toBe(
      'anna@example.com',
    );
  });
});
