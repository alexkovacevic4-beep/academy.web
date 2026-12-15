import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { TokenStorageService } from './token-storage.service';

export type Ruolo = 'Utente' | 'Admin';

// stessa forma di User in its_2527_api_server (src/api/user/user.entity.ts)
export interface User {
  id: number;
  nome: string;
  cognome: string;
  email: string;
  ruolo: Ruolo;
}

export interface RegisterData {
  nome: string;
  cognome: string;
  email: string;
  password: string;
}

// stessa regola di RegisterDto nel backend
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  protected http = inject(HttpClient);
  protected tokenStorage = inject(TokenStorageService);

  protected _currentUser = signal<User | null>(null);
  currentUser = this._currentUser.asReadonly();

  isAuthenticated = computed(() => {
    return !!this.currentUser();
  });

  isAdmin = computed(() => this.currentUser()?.ruolo === 'Admin');

  /** Carica l'utente corrente a partire dal token salvato (chiamato all'avvio, vedi app.config.ts). */
  fetchUser(): Observable<User | null> {
    if (!this.tokenStorage.hasToken()) {
      this._currentUser.set(null);
      return of(null);
    }

    return this.http.get<User>('/api/users/me')
      .pipe(
        catchError((err: HttpErrorResponse) => {
          // il token viene scartato solo se il server lo rifiuta, non se il server è irraggiungibile
          if (err.status === 401) {
            this.tokenStorage.removeToken();
          }
          return of(null);
        }),
        tap(user => this._currentUser.set(user))
      );
  }

  login(email: string, password: string) {
    return this.http.post<{ user: User, token: string }>('/api/login', { email, password })
      .pipe(
        tap(res => this.tokenStorage.setToken(res.token)),
        map(res => res.user),
        tap(user => this._currentUser.set(user))
      );
  }

  /** Registra un nuovo utente (ruolo Utente), che può subito accedere. */
  register(data: RegisterData) {
    return this.http.post<User>('/api/register', data);
  }

  logout() {
    this.tokenStorage.removeToken();
    this._currentUser.set(null);
  }

}

/** Traduce in italiano gli errori restituiti dal backend. */
export function authErrorMessage(err: HttpErrorResponse): string {
  if (err.status === 0) {
    return 'Impossibile contattare il server. Riprova più tardi.';
  }

  const body = err.error ?? {};
  const message: string = body.message ?? '';

  if (body.error === 'UserExists') {
    return 'Esiste già un account con questa email.';
  }
  if (message === 'invalid email or password') {
    return 'Email o password non corretti.';
  }
  if (body.error === 'ValidationError') {
    return 'Dati non validi: ' + message;
  }
  return message || 'Si è verificato un errore imprevisto.';
}

