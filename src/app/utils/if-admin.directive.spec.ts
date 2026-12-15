import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IfAdminDirective } from './if-admin.directive';
import { AuthService } from '../services/auth.service';

@Component({
  imports: [IfAdminDirective],
  template: `
    <span *appIfAdmin="true; else nonAdmin" class="admin">admin</span>
    <ng-template #nonAdmin><span class="non-admin">non admin</span></ng-template>
    <span *appIfAdmin class="solo-admin">solo admin</span>
    <span *appIfAdmin="false" class="solo-utenti">solo utenti</span>
  `,
})
class HostComponent {}

describe('IfAdminDirective', () => {
  const admin = signal(false);

  beforeEach(() => {
    admin.set(false);
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: AuthService, useValue: { isAdmin: admin } }],
    });
  });

  it('mostra il template giusto e si aggiorna quando cambia il ruolo', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.admin')).toBeNull();
    expect(el.querySelector('.non-admin')).toBeTruthy();
    expect(el.querySelector('.solo-admin')).toBeNull();
    expect(el.querySelector('.solo-utenti')).toBeTruthy();

    admin.set(true);
    fixture.detectChanges();
    expect(el.querySelector('.admin')).toBeTruthy();
    expect(el.querySelector('.non-admin')).toBeNull();
    expect(el.querySelector('.solo-admin')).toBeTruthy();
    expect(el.querySelector('.solo-utenti')).toBeNull();
  });
});
