import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from "@angular/router";
import { filter } from 'rxjs';
import { UserMenuComponent } from "../user-menu/user-menu.component";
import { AuthService } from '../../services/auth.service';
import { IfAuthenticatedDirective } from "../../utils/if-authenticated.directive";
import { IfAdminDirective } from "../../utils/if-admin.directive";

const SEZIONI_REFERENTE = [
  { value: 'catalogo', label: 'Catalogo corsi' },
  { value: 'assegnazioni', label: 'Assegnazioni' },
  { value: 'dipendenti', label: 'Dipendenti' },
  { value: 'statistiche', label: 'Riepilogo e statistiche' },
];

/** Menu laterale per chi ha fatto l'accesso (a scomparsa sul telefono), barra in alto per gli ospiti. */
@Component({
  selector: 'app-navbar',
  imports: [
    RouterLink,
    RouterLinkActive,
    UserMenuComponent,
    IfAuthenticatedDirective,
    IfAdminDirective],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {
  private authSrv = inject(AuthService);
  private router = inject(Router);

  protected readonly sezioni = SEZIONI_REFERENTE;

  currentUser = this.authSrv.currentUser;
  /** solo sul telefono: menu aperto o chiuso */
  menuAperto = signal(false);
  /** sezione dell'area referente aperta, null nelle altre pagine */
  sezioneAttiva = signal(this.leggiSezione());

  constructor() {
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      takeUntilDestroyed(),
    ).subscribe(() => {
      this.sezioneAttiva.set(this.leggiSezione());
      this.menuAperto.set(false);
    });
  }

  logout() {
    this.authSrv.logout();
    this.router.navigate(['/login']);
  }

  // senza ?sezione l'area referente apre il catalogo (vedi AdminComponent)
  private leggiSezione(): string | null {
    const url = this.router.parseUrl(this.router.url);
    if (url.root.children['primary']?.segments[0]?.path !== 'admin') return null;
    const sezione = url.queryParams['sezione'];
    return SEZIONI_REFERENTE.some(s => s.value === sezione) ? sezione : 'catalogo';
  }
}
