import { Component, computed, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { Observable } from 'rxjs';
import { AcademyAdminStore } from '../academy-admin.store';
import { Corso, messaggioErrore } from '../../../services/academy-admin.service';
import { oggiIso } from '../../../services/corsi.service';
import { NotificheService } from '../../../services/notifiche.service';
import { chiediConferma } from '../conferma-dialog/conferma-dialog.component';

// il backend accetta al massimo una cifra decimale (es. 1.5 ore)
const unDecimale = (control: AbstractControl): ValidationErrors | null => {
  const v = Number(control.value);
  return Number.isFinite(v) && Math.round(v * 10) !== v * 10 ? { decimali: true } : null;
};

type FiltroAttivo = '' | 'attivi' | 'disattivati';

@Component({
  selector: 'app-catalogo-corsi',
  imports: [ReactiveFormsModule, DecimalPipe],
  templateUrl: './catalogo-corsi.component.html',
  styleUrl: './catalogo-corsi.component.css',
})
export class CatalogoCorsiComponent {
  protected store = inject(AcademyAdminStore);
  private modal = inject(NgbModal);
  private notifiche = inject(NotificheService);
  private fb = inject(FormBuilder);

  private formTpl = viewChild.required<TemplateRef<unknown>>('formCorso');

  // --- filtri del catalogo ---
  cerca = signal('');
  filtroCategoria = signal('');
  filtroAttivo = signal<FiltroAttivo>('');

  corsiFiltrati = computed(() => {
    const testo = this.cerca().trim().toLowerCase();
    const categoria = this.filtroCategoria();
    const attivo = this.filtroAttivo();
    return this.store.corsi().filter(c =>
      (!testo || c.titolo.toLowerCase().includes(testo) || (c.descrizione ?? '').toLowerCase().includes(testo))
      && (!categoria || c.categoria === categoria)
      && (!attivo || (attivo === 'attivi') === c.attivo));
  });

  // --- form crea / modifica ---
  /** Corso in modifica; null quando si sta creando un nuovo corso. */
  inModifica = signal<Corso | null>(null);
  salvataggio = signal(false);
  erroreForm = signal<string | null>(null);
  tentatoInvio = signal(false);

  // dipendenti a cui assegnare subito il nuovo corso (facoltativi: si può assegnare anche in seguito)
  cercaDipendente = signal('');
  dipendentiSelezionati = signal<ReadonlySet<number>>(new Set());
  dipendentiFiltrati = computed(() => {
    const testo = this.cercaDipendente().trim().toLowerCase();
    return this.store.utenti().filter(u => !testo
      || `${u.nome} ${u.cognome} ${u.email}`.toLowerCase().includes(testo));
  });

  protected readonly oggi = oggiIso();

  form = this.fb.nonNullable.group({
    titolo: ['', [Validators.required, Validators.maxLength(200)]],
    descrizione: [''],
    categoria: ['', [Validators.required, Validators.maxLength(100)]],
    durataOre: [1, [Validators.required, Validators.min(0.5), Validators.max(9999), unDecimale]],
    obbligatorio: [false],
    attivo: [true],
    dataScadenza: [''],
  });

  private modalRef: NgbModalRef | null = null;
  // azione in corso su una riga del catalogo (per disabilitarne i pulsanti)
  azioneSu = signal<number | null>(null);
  erroreAzione = signal<string | null>(null);

  nuovo() {
    this.inModifica.set(null);
    this.form.reset({ titolo: '', descrizione: '', categoria: '', durataOre: 1, obbligatorio: false, attivo: true, dataScadenza: '' });
    this.dipendentiSelezionati.set(new Set());
    this.cercaDipendente.set('');
    this.apriForm();
  }

  modifica(corso: Corso) {
    this.inModifica.set(corso);
    this.form.reset({
      titolo: corso.titolo,
      descrizione: corso.descrizione ?? '',
      categoria: corso.categoria,
      durataOre: corso.durataOre,
      obbligatorio: corso.obbligatorio,
      attivo: corso.attivo,
      dataScadenza: '',
    });
    this.apriForm();
  }

  toggleDipendente(id: number) {
    this.dipendentiSelezionati.update(sel => {
      const nuovo = new Set(sel);
      if (nuovo.has(id)) {
        nuovo.delete(id);
      } else {
        nuovo.add(id);
      }
      return nuovo;
    });
  }

  selezionaTuttiFiltrati() {
    this.dipendentiSelezionati.update(sel => new Set([...sel, ...this.dipendentiFiltrati().map(u => u.id)]));
  }

  isInvalid(name: keyof typeof this.form.controls) {
    const control = this.form.controls[name];
    return (control.touched || this.tentatoInvio()) && control.invalid;
  }

  scadenzaNelPassato() {
    const data = this.form.controls.dataScadenza.value;
    return !this.inModifica() && this.dipendentiSelezionati().size > 0 && !!data && data < this.oggi;
  }

  salva() {
    this.tentatoInvio.set(true);
    const corso = this.inModifica();
    if (this.form.invalid || this.scadenzaNelPassato()) {
      return;
    }

    const v = this.form.getRawValue();
    const dati = {
      titolo: v.titolo.trim(),
      descrizione: v.descrizione.trim() || undefined,
      categoria: v.categoria.trim(),
      durataOre: Number(v.durataOre),
      obbligatorio: v.obbligatorio,
    };

    const assegnati = this.dipendentiSelezionati().size;
    const conferma = corso
      ? `Corso "${dati.titolo}" aggiornato.`
      : `Corso "${dati.titolo}" creato${assegnati ? ` e assegnato a ${assegnati} ${assegnati === 1 ? 'dipendente' : 'dipendenti'}` : ''}.`;
    const richiesta = corso
      ? this.store.aggiornaCorso(corso.id, { ...dati, attivo: v.attivo })
      : this.store.creaCorso({
          ...dati,
          dipendenti: [...this.dipendentiSelezionati()],
          // la scadenza riguarda le assegnazioni: senza dipendenti non serve
          dataScadenza: this.dipendentiSelezionati().size ? v.dataScadenza || undefined : undefined,
        });

    this.salvataggio.set(true);
    this.erroreForm.set(null);
    richiesta.subscribe({
      next: () => {
        this.salvataggio.set(false);
        this.modalRef?.close();
        this.notifiche.successo(conferma);
      },
      error: (err: HttpErrorResponse) => {
        this.salvataggio.set(false);
        this.erroreForm.set(messaggioErrore(err, 'Non è stato possibile salvare il corso.'));
      }
    });
  }

  async disattiva(corso: Corso) {
    const ok = await chiediConferma(this.modal, {
      titolo: 'Disattiva corso',
      messaggio: `"${corso.titolo}" non sarà più visibile ai dipendenti e non potrà essere assegnato. Potrai riattivarlo in seguito.`,
      conferma: 'Disattiva',
    });
    if (ok) {
      this.esegui(corso.id, this.store.disattivaCorso(corso.id), `Corso "${corso.titolo}" disattivato.`);
    }
  }

  riattiva(corso: Corso) {
    this.esegui(corso.id, this.store.riattivaCorso(corso), `Corso "${corso.titolo}" riattivato.`);
  }

  async elimina(corso: Corso) {
    const ok = await chiediConferma(this.modal, {
      titolo: 'Elimina corso',
      messaggio: `Vuoi eliminare definitivamente "${corso.titolo}"? L'operazione non si può annullare.`,
      conferma: 'Elimina',
      pericoloso: true,
    });
    if (ok) {
      this.esegui(corso.id, this.store.eliminaCorso(corso.id), `Corso "${corso.titolo}" eliminato.`);
    }
  }

  numAssegnazioni(corso: Corso) {
    return this.store.assegnazioniPerCorso().get(corso.id) ?? 0;
  }

  private esegui(id: number, richiesta: Observable<unknown>, conferma: string) {
    this.azioneSu.set(id);
    this.erroreAzione.set(null);
    richiesta.subscribe({
      next: () => {
        this.azioneSu.set(null);
        this.notifiche.successo(conferma);
      },
      error: (err: HttpErrorResponse) => {
        this.azioneSu.set(null);
        this.erroreAzione.set(messaggioErrore(err));
      }
    });
  }

  private apriForm() {
    this.erroreForm.set(null);
    this.tentatoInvio.set(false);
    this.salvataggio.set(false);
    this.modalRef = this.modal.open(this.formTpl(), { size: 'lg', backdrop: 'static' });
  }
}
