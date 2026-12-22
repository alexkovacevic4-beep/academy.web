import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';

import { App } from '../../app';
import { routes } from '../../app.routes';
import { AuthService } from '../../services/auth.service';

describe('HomeComponent', () => {
  function configura(autenticato: boolean) {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideRouter(routes)],
    });
    vi.spyOn(TestBed.inject(AuthService), 'isAuthenticated').mockReturnValue(autenticato);
  }

  async function apri(url: string) {
    configura(false);
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra la pagina iniziale agli ospiti, senza la navbar', async () => {
    const el = await apri('/');
    expect(el.querySelector('app-home h1')?.textContent).toContain('Sai sempre quale corso fare');
    expect(el.querySelector('app-navbar')).toBeNull();
    const link = [...el.querySelectorAll('app-home a')].map(a => a.getAttribute('href'));
    expect(link).toContain('/login');
    expect(link).toContain('/register');
  });

  it('mostra la navbar nelle altre pagine', async () => {
    const el = await apri('/login');
    expect(el.querySelector('app-home')).toBeNull();
    expect(el.querySelector('app-navbar')).not.toBeNull();
  });

  it('manda alla dashboard chi ha già fatto l\'accesso', async () => {
    configura(true);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    expect(router.url).toBe('/dashboard');
  });
});
