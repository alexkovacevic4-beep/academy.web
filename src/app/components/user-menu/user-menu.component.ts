import { Component, computed, input, output } from '@angular/core';
import { NgbDropdown, NgbDropdownToggle, NgbDropdownMenu, NgbDropdownItem } from '@ng-bootstrap/ng-bootstrap';
import { User } from '../../services/auth.service';

@Component({
  selector: 'app-user-menu',
  imports: [
    NgbDropdown,
    NgbDropdownToggle,
    NgbDropdownMenu,
    NgbDropdownItem,
  ],
  templateUrl: './user-menu.component.html',
  styleUrl: './user-menu.component.css',
})
export class UserMenuComponent {
  user = input.required<User>();

  fullName = computed(() => `${this.user().nome} ${this.user().cognome}`);
  // il backend non ha la foto profilo: mostro le iniziali
  initials = computed(() => (this.user().nome.charAt(0) + this.user().cognome.charAt(0)).toUpperCase());

  logoutEvent = output({ alias: 'logout' });

  logout() {
    this.logoutEvent.emit();
  }
}
