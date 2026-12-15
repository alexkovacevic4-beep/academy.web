import { Component, inject } from '@angular/core';
import { NgbToast } from '@ng-bootstrap/ng-bootstrap';
import { NotificheService } from '../../services/notifiche.service';

/** Messaggi di conferma in basso a destra (vedi NotificheService). */
@Component({
  selector: 'app-notifiche',
  imports: [NgbToast],
  template: `
    <div class="toast-container position-fixed bottom-0 end-0 p-3" aria-live="polite" aria-atomic="false">
      @for (n of notificheSrv.notifiche(); track n.id) {
        <ngb-toast class="text-bg-success border-0" [autohide]="true" [delay]="4000" (hidden)="notificheSrv.chiudi(n.id)">
          <div class="d-flex align-items-center gap-2">
            <span class="flex-grow-1">{{ n.testo }}</span>
            <button type="button" class="btn-close btn-close-white" aria-label="Chiudi"
              (click)="notificheSrv.chiudi(n.id)"></button>
          </div>
        </ngb-toast>
      }
    </div>
  `,
  styles: `
    .toast-container {
      z-index: 1090;
    }
  `,
})
export class NotificheComponent {
  protected notificheSrv = inject(NotificheService);
}
