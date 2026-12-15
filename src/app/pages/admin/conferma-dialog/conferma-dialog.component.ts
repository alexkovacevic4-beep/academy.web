import { Component, inject, signal } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';

/** Finestra di conferma per le azioni irreversibili: aprila con chiediConferma(). */
@Component({
  selector: 'app-conferma-dialog',
  template: `
    <div class="modal-header">
      <h2 class="modal-title h5">{{ titolo() }}</h2>
      <button type="button" class="btn-close" aria-label="Chiudi" (click)="modal.dismiss()"></button>
    </div>
    <div class="modal-body">
      <p class="mb-0">{{ messaggio() }}</p>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-outline-secondary" (click)="modal.dismiss()">Annulla</button>
      <button type="button" class="btn" [class]="pericoloso() ? 'btn-danger' : 'btn-primary'" (click)="modal.close(true)">
        {{ conferma() }}
      </button>
    </div>
  `,
})
export class ConfermaDialogComponent {
  protected modal = inject(NgbActiveModal);

  // impostati da chiediConferma() tramite componentInstance
  titolo = signal('Conferma');
  messaggio = signal('');
  conferma = signal('Conferma');
  pericoloso = signal(false);
}

export interface OpzioniConferma {
  titolo: string;
  messaggio: string;
  conferma?: string;
  pericoloso?: boolean;
}

/** Apre la finestra di conferma; restituisce true se l'utente conferma. */
export async function chiediConferma(modal: NgbModal, opzioni: OpzioniConferma): Promise<boolean> {
  const ref = modal.open(ConfermaDialogComponent, { centered: true });
  const dialog = ref.componentInstance as ConfermaDialogComponent;
  dialog.titolo.set(opzioni.titolo);
  dialog.messaggio.set(opzioni.messaggio);
  dialog.conferma.set(opzioni.conferma ?? 'Conferma');
  dialog.pericoloso.set(opzioni.pericoloso ?? false);
  try {
    return await ref.result === true;
  } catch {
    return false; // chiusa senza confermare
  }
}
