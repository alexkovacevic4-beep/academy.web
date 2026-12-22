import { TestBed } from '@angular/core/testing';
import { computed, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';

import { NavbarComponent } from './navbar.component';
import { AuthService, User } from '../../services/auth.service';

async function setup(ruolo: User['ruolo'] | null, url = '/dashboard') {
  const user = signal<User | null>(ruolo && { id: 1, nome: 'Mario', cognome: 'Rossi', email: 'mario@example.com', ruolo });
  TestBed.configureTestingModule({
    imports: [NavbarComponent],
    providers: [
      provideHttpClient(), provideRouter([{ path: '**', children: [] }]),
      { provide: AuthService, useValue: {
        currentUser: user,
        isAuthenticated: computed(() => !!user()),
        isAdmin: computed(() => user()?.ruolo === 'Admin'),
      } },
    ],
  });
  const router = TestBed.inject(Router);
  await router.navigateByUrl(url);
  const fixture = TestBed.createComponent(NavbarComponent);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const voci = () => [...el.querySelectorAll('nav a')].map(a => a.textContent?.trim());
  const attiva = () => el.querySelector('nav [aria-current="page"]')?.textContent?.trim();
  return { fixture, router, el, voci, attiva };
}

describe('NavbarComponent', () => {
  it('agli ospiti mostra solo accesso e registrazione', async () => {
    const { voci } = await setup(null, '/login');
    expect(voci()).toEqual(['Accedi', 'Registrati']);
  });

  it('al dipendente non mostra l\'area referente', async () => {
    const { voci, el } = await setup('Utente');
    expect(voci()).toEqual(['Dashboard', 'I miei corsi']);
    expect(el.textContent).toContain('Mario Rossi');
  });

  it('al referente mostra le sezioni e segna quella aperta', async () => {
    const { voci, attiva, router, fixture } = await setup('Admin', '/admin');
    expect(voci()).toEqual(['Dashboard', 'I miei corsi', 'Catalogo corsi', 'Assegnazioni', 'Dipendenti', 'Riepilogo e statistiche']);
    expect(attiva()).toBe('Catalogo corsi');

    await router.navigateByUrl('/admin?sezione=assegnazioni&stato=Scaduto');
    await fixture.whenStable();
    expect(attiva()).toBe('Assegnazioni');
  });

  it('chiude il menu del telefono quando si cambia pagina', async () => {
    const { fixture, router } = await setup('Utente');
    fixture.componentInstance.menuAperto.set(true);
    await router.navigateByUrl('/corsi');
    expect(fixture.componentInstance.menuAperto()).toBe(false);
  });
});
