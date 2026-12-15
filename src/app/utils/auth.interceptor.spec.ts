import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';

import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';
import { TokenStorageService } from '../services/token-storage.service';

describe('authInterceptor', () => {
  const autenticato = signal(true);
  let logout: ReturnType<typeof vi.fn>;
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    autenticato.set(true);
    logout = vi.fn(() => autenticato.set(false));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TokenStorageService, useValue: { getToken: () => 'abc' } },
        { provide: AuthService, useValue: { isAuthenticated: computed(() => autenticato()), logout } },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  it('aggiunge il token alle richieste', () => {
    http.get('/api/corsi').subscribe();
    expect(httpTesting.expectOne('/api/corsi').request.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('con un 401 a sessione aperta fa logout e torna al login', () => {
    http.get('/api/corsi').subscribe({ error: () => {} });
    httpTesting.expectOne('/api/corsi').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], expect.objectContaining({
      queryParams: expect.objectContaining({ sessione: 'scaduta' }),
    }));
  });

  it('non interviene se l\'utente non è autenticato (es. login fallito)', () => {
    autenticato.set(false);
    http.post('/api/login', {}).subscribe({ error: () => {} });
    httpTesting.expectOne('/api/login').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
