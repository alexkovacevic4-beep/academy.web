import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { CorsiComponent } from './pages/corsi/corsi.component';
import { AdminComponent } from './pages/admin/admin.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { authGuard } from './utils/auth.guard';
import { adminGuard } from './utils/admin.guard';
import { guestGuard } from './utils/guest.guard';

export const routes: Routes = [
  // le uniche pagine accessibili senza login (chi è già autenticato va alla dashboard)
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [guestGuard],
    title: 'Accedi'
  },
  {
    path: 'register',
    component: RegisterComponent,
    canActivate: [guestGuard],
    title: 'Registrati'
  },

  // tutto il resto richiede il login: authGuard protegge ogni rotta figlia
  {
    path: '',
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard'
      },
      {
        path: 'dashboard',
        component: DashboardComponent,
        title: 'Dashboard'
      },
      {
        path: 'corsi',
        component: CorsiComponent,
        title: 'I miei corsi'
      },
      {
        path: 'admin',
        component: AdminComponent,
        canActivate: [adminGuard],
        title: 'Area referente academy'
      },
      {
        path: '**',
        redirectTo: 'dashboard'
      }
    ]
  }
];
