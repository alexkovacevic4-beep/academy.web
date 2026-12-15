import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IfAuthenticatedDirective } from './if-authenticated.directive';
import { AuthService } from '../services/auth.service';

@Component({
  imports: [IfAuthenticatedDirective],
  template: `
    <span *ifAuthenticated="true; else guest" class="logged">logged</span>
    <ng-template #guest><span class="guest">guest</span></ng-template>
  `,
})
class HostComponent {}

describe('IfAuthenticatedDirective', () => {
  const authenticated = signal(false);

  beforeEach(() => {
    authenticated.set(false);
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: AuthService, useValue: { isAuthenticated: authenticated } }],
    });
  });

  it('shows the else template when not authenticated, the main one when authenticated', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.guest')).toBeTruthy();
    expect(el.querySelector('.logged')).toBeNull();

    authenticated.set(true);
    fixture.detectChanges();
    expect(el.querySelector('.logged')).toBeTruthy();
    expect(el.querySelector('.guest')).toBeNull();
  });
});
