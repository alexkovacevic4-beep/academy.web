import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

const checkAuth = (state: RouterStateSnapshot) => {
  const authSrv = inject(AuthService);
  const router = inject(Router);

  if (!authSrv.isAuthenticated()) {
    // dopo il login si torna alla pagina richiesta (la dashboard non serve ricordarla)
    const dest = state.url === '/' || state.url === '/dashboard' ? undefined : state.url;
    return router.createUrlTree(['/login'], { queryParams: { dest } });
  }

  return true;
};

/**
 * Lascia passare solo gli utenti autenticati, gli altri vanno al login.
 * Usato come canActivateChild sulla rotta che contiene tutte le pagine protette (vedi app.routes.ts).
 */
export const authGuard: CanActivateFn & CanActivateChildFn = (_route, state) => checkAuth(state);
