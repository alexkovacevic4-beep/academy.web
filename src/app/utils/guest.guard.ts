import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Per login e registrazione: chi ha già fatto l'accesso viene mandato alla dashboard. */
export const guestGuard: CanActivateFn = () => {
  return inject(AuthService).isAuthenticated()
    ? inject(Router).createUrlTree(['/dashboard'])
    : true;
};
