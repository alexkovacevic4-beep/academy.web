import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { TokenStorageService } from '../services/token-storage.service';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authToken = inject(TokenStorageService).getToken();
  const authSrv = inject(AuthService);
  const router = inject(Router);

  const authReq = authToken
    ? req.clone({ headers: req.headers.set('Authorization', `Bearer ${authToken}`) })
    : req;

  return next(authReq).pipe(
    catchError(err => {
      // token scaduto o non più valido mentre l'utente usa l'app: si torna al login.
      // Il login fallito e il controllo all'avvio (utente non ancora autenticato) non passano di qui
      if (err instanceof HttpErrorResponse && err.status === 401 && authSrv.isAuthenticated()) {
        authSrv.logout();
        router.navigate(['/login'], { queryParams: { dest: router.url, sessione: 'scaduta' } });
      }
      return throwError(() => err);
    })
  );
};
