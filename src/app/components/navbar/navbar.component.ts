import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterModule } from "@angular/router";
import { UserMenuComponent } from "../user-menu/user-menu.component";
import { AuthService } from '../../services/auth.service';
import { IfAuthenticatedDirective } from "../../utils/if-authenticated.directive";
import { IfAdminDirective } from "../../utils/if-admin.directive";

@Component({
  selector: 'app-navbar',
  imports: [
    RouterLink,
    RouterLinkActive,
    UserMenuComponent,
    RouterModule,
    IfAuthenticatedDirective,
    IfAdminDirective],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {
  private authSrv = inject(AuthService);
  private router = inject(Router);

  currentUser = this.authSrv.currentUser;

  logout() {
    this.authSrv.logout();
    this.router.navigate(['/login']);
  }
}
