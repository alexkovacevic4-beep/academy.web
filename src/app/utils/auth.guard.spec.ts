import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';
import { AuthService } from '../services/auth.service';

describe('authGuard e guestGuard', () => {
  const autenticato = signal(false);

  const esegui = (guard: typeof authGuard | typeof guestGuard, url: string) =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot)) as boolean | UrlTree;

  const urlDi = (result: boolean | UrlTree) =>
    result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : result;

  beforeEach(() => {
    autenticato.set(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: computed(() => autenticato()) } },
      ],
    });
  });

  it('authGuard manda al login chi non è autenticato, ricordando la pagina richiesta', () => {
    expect(urlDi(esegui(authGuard, '/corsi?id=3'))).toBe('/login?dest=%2Fcorsi%3Fid%3D3');
    expect(urlDi(esegui(authGuard, '/dashboard'))).toBe('/login');
  });

  it('authGuard lascia passare chi è autenticato', () => {
    autenticato.set(true);
    expect(esegui(authGuard, '/corsi')).toBe(true);
  });

  it('guestGuard manda alla dashboard chi è già autenticato', () => {
    expect(esegui(guestGuard, '/login')).toBe(true);
    autenticato.set(true);
    expect(urlDi(esegui(guestGuard, '/login'))).toBe('/dashboard');
  });
});
