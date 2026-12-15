import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

// da usare dopo authGuard: lascia passare solo il referente academy (ruolo Admin)
export const adminGuard: CanActivateFn = () => {
  const authSrv = inject(AuthService);
  return authSrv.isAdmin() ? true : inject(Router).createUrlTree(['/dashboard']);
};
