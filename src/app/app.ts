import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { NavbarComponent } from "./components/navbar/navbar.component";
import { NotificheComponent } from "./components/notifiche/notifiche.component";

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  imports: [
    RouterOutlet,
    NavbarComponent,
    NotificheComponent,
  ]
})
export class App {
  private router = inject(Router);

  // la navbar compare dopo la prima navigazione, tranne nelle rotte con data.senzaNavbar
  protected mostraNavbar = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map(() => !this.router.routerState.snapshot.root.firstChild?.data['senzaNavbar'])),
    { initialValue: false });
}
