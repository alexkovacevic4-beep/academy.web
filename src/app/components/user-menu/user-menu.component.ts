import { Component, computed, input, output } from '@angular/core';
import { User } from '../../services/auth.service';

/** Chi ha fatto l'accesso, con il pulsante per uscire (in fondo al menu laterale). */
@Component({
  selector: 'app-user-menu',
  templateUrl: './user-menu.component.html',
  styleUrl: './user-menu.component.css',
})
export class UserMenuComponent {
  user = input.required<User>();

  fullName = computed(() => `${this.user().nome} ${this.user().cognome}`);

  logoutEvent = output({ alias: 'logout' });

  logout() {
    this.logoutEvent.emit();
  }
}
