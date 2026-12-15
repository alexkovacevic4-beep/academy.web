import { afterNextRender, Component, computed, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { Observable } from 'rxjs';
import { AcademyAdminStore } from '../academy-admin.store';
import { Assegnazione, messaggioErrore, StatoModificabile } from '../../../services/academy-admin.service';
import { oggiIso, StatoAssegnazione, STATI } from '../../../services/corsi.service';
import { NotificheService } from '../../../services/notifiche.service';
import { chiediConferma } from '../conferma-dialog/conferma-dialog.component';
import { DipendentePickerComponent } from '../dipendente-picker/dipendente-picker.component';

@Component({
  selector: 'app-assegnazioni',
  imports: [ReactiveFormsModule, DatePipe, DipendentePickerComponent],
  templateUrl: './assegnazioni.component.html',
  styleUrl: './assegnazioni.component.css',
})
export class AssegnazioniComponent {
  protected store = inject(AcademyAdminStore);
  private modal = inject(NgbModal);
  private notifiche = inject(NotificheService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private nuovaTpl = viewChild.required<TemplateRef<unknown>>('formNuova');
  private modificaTpl = viewChild.required<TemplateRef<unknown>>('formModifica');

  protected readonly stati = STATI;
  protected readonly statiModificabili = STATI.filter(s => s.value !== 'Scaduto' && s.value !== 'Annullato');
  protected readonly oggi = oggiIso();

  // --- filtri ---
  filtroDipendente = signal<number | null>(null);
  filtroCorso = signal<number | null>(null);
  filtroCategoria = signal('');
  filtroStato = signal<StatoAssegnazione | ''>('');

  filtriAttivi = computed(() =>
    this.filtroDipendente() !== null || this.filtroCorso() !== null || !!this.filtroCategoria() || !!this.filtroStato());

  assegnazioniFiltrate = computed(() => {
    const dipendente = this.filtroDipendente();
    const corso = this.filtroCorso();
    const categoria = this.filtroCategoria();
    const stato = this.filtroStato();
    return this.store.assegnazioni().filter(a =>
      (dipendente === null || a.dipendenteId === dipendente)
      && (corso === null || a.corsoId === corso)
      && (!categoria || a.categoria === categoria)
      && (!stato || a.stato === stato));
  });

  /** Conteggio per stato delle assegnazioni filtrate (tranne il filtro stato stesso). */
  riepilogo = computed(() => {
    const conteggio: Record<StatoAssegnazione, number> = { Assegnato: 0, InCorso: 0, Completato: 0, Scaduto: 0, Annullato: 0 };
    for (const a of this.assegnazioniFiltrate()) {
      conteggio[a.stato]++;
    }
    return conteggio;
  });

  // --- form ---
  salvataggio = signal(false);
  erroreForm = signal<string | null>(null);
  tentatoInvio = signal(false);
  inModifica = signal<Assegnazione | null>(null);
  azioneSu = signal<number | null>(null);
  erroreAzione = signal<string | null>(null);
  private modalRef: NgbModalRef | null = null;

  nuovaForm = this.fb.group({
    corsoId: this.fb.control<number | null>(null, Validators.required),
    dipendenteId: this.fb.control<number | null>(null, Validators.required),
    dataScadenza: this.fb.nonNullable.control(''),
  });
  // valori del form come signal, per gli avvisi calcolati nel template
  private nuovaValori = signal(this.nuovaForm.getRawValue());

  modificaForm = this.fb.nonNullable.group({
    dataScadenza: [''],
    stato: ['Assegnato' as StatoModificabile, Validators.required],
  });

  constructor() {
    // ?stato=Scaduto e ?dipendente=5 preimpostano i filtri (link da dashboard e sezione Dipendenti)
    const params = this.route.snapshot.queryParamMap;
    const stato = params.get('stato');
    if (STATI.some(s => s.value === stato)) {
      this.filtroStato.set(stato as StatoAssegnazione);
    }
    const dipendente = Number(params.get('dipendente'));
    if (this.store.utenti().some(u => u.id === dipendente)) {
      this.filtroDipendente.set(dipendente);
    }
    // ?nuova=1 apre subito il modulo di nuova assegnazione (con il dipendente filtrato già scelto);
    // il parametro viene tolto dall'URL perché ricaricando la pagina non si riapra
    if (params.get('nuova') === '1') {
      afterNextRender(() => {
        this.nuova();
        this.router.navigate([], {
          relativeTo: this.route, queryParams: { nuova: null }, queryParamsHandling: 'merge', replaceUrl: true,
        });
      });
    }
    this.nuovaForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.nuovaValori.set(this.nuovaForm.getRawValue()));
  }

  /** Avviso se il dipendente scelto ha già quel corso aperto (il backend lo rifiuterebbe). */
  giaAssegnato = computed(() => {
    const { corsoId, dipendenteId } = this.nuovaValori();
    if (!corsoId || !dipendenteId) return false;
    return this.store.assegnazioni().some(a =>
      a.corsoId === Number(corsoId) && a.dipendenteId === Number(dipendenteId)
      && a.stato !== 'Completato' && a.stato !== 'Annullato');
  });

  dipendenteNonValido() {
    return (this.tentatoInvio() && this.nuovaForm.controls.dipendenteId.invalid) || this.giaAssegnato();
  }

  azzeraFiltri() {
    this.filtroDipendente.set(null);
    this.filtroCorso.set(null);
    this.filtroCategoria.set('');
    this.filtroStato.set('');
  }

  /** Valore di una select numerica: '' = nessun filtro. */
  numeroONull(value: string) {
    return value === '' ? null : Number(value);
  }

  nuova() {
    // se è filtrato un dipendente o un corso li propongo già nel form
    this.nuovaForm.reset({
      corsoId: this.store.corsiAttivi().some(c => c.id === this.filtroCorso()) ? this.filtroCorso() : null,
      dipendenteId: this.filtroDipendente(),
      dataScadenza: '',
    });
    this.apri(this.nuovaTpl());
  }

  modifica(a: Assegnazione) {
    this.inModifica.set(a);
    this.modificaForm.reset({
      dataScadenza: a.dataScadenza ?? '',
      // 'Scaduto' è calcolato: per riaprire il corso basta spostare la scadenza
      // le annullate non arrivano qui: il pulsante Modifica non c'è
      stato: a.stato === 'Scaduto' || a.stato === 'Annullato' ? 'Assegnato' : a.stato,
    });
    this.apri(this.modificaTpl());
  }

  scadenzaNuovaNonValida() {
    const data = this.nuovaForm.controls.dataScadenza.value;
    return !!data && data < this.oggi;
  }

  scadenzaModificaNonValida() {
    const data = this.modificaForm.controls.dataScadenza.value;
    const a = this.inModifica();
    return !!a && !!data && data < a.dataAssegnazione;
  }

  salvaNuova() {
    this.tentatoInvio.set(true);
    if (this.nuovaForm.invalid || this.scadenzaNuovaNonValida() || this.giaAssegnato()) {
      return;
    }
    const v = this.nuovaForm.getRawValue();
    const corso = this.store.corsi().find(c => c.id === Number(v.corsoId));
    const dipendente = this.store.utenti().find(u => u.id === Number(v.dipendenteId));
    this.salvaCon(this.store.creaAssegnazione({
      corsoId: Number(v.corsoId),
      dipendenteId: Number(v.dipendenteId),
      dataScadenza: v.dataScadenza || undefined,
    }), `Corso "${corso?.titolo}" assegnato a ${dipendente?.nome} ${dipendente?.cognome}.`);
  }

  salvaModifica() {
    this.tentatoInvio.set(true);
    const a = this.inModifica();
    if (!a || this.modificaForm.invalid || this.scadenzaModificaNonValida()) {
      return;
    }
    const v = this.modificaForm.getRawValue();
    this.salvaCon(this.store.aggiornaAssegnazione(a.id, {
      dataScadenza: v.dataScadenza || null,
      stato: v.stato,
    }), `Assegnazione di "${a.corsoTitolo}" a ${a.dipendenteNome} ${a.dipendenteCognome} aggiornata.`);
  }

  async annulla(a: Assegnazione) {
    const ok = await chiediConferma(this.modal, {
      titolo: 'Annulla assegnazione',
      messaggio: `Vuoi annullare l'assegnazione di "${a.corsoTitolo}" a ${a.dipendenteNome} ${a.dipendenteCognome}? `
        + `Il dipendente non la vedrà più; resterà nello storico con stato "Annullato" e non potrà più essere modificata.`,
      conferma: 'Annulla assegnazione',
      pericoloso: true,
    });
    if (!ok) return;

    this.azioneSu.set(a.id);
    this.erroreAzione.set(null);
    this.store.annullaAssegnazione(a.id).subscribe({
      next: () => {
        this.azioneSu.set(null);
        this.notifiche.successo(`Assegnazione di "${a.corsoTitolo}" a ${a.dipendenteNome} ${a.dipendenteCognome} annullata.`);
      },
      error: (err: HttpErrorResponse) => {
        this.azioneSu.set(null);
        this.erroreAzione.set(messaggioErrore(err));
      }
    });
  }

  etichettaStato(stato: StatoAssegnazione) {
    return STATI.find(s => s.value === stato)?.label ?? stato;
  }

  classeStato(stato: StatoAssegnazione) {
    switch (stato) {
      case 'Completato': return 'text-bg-success';
      case 'Scaduto': return 'text-bg-danger';
      case 'InCorso': return 'text-bg-info';
      case 'Annullato': return 'text-bg-light border text-decoration-line-through';
      default: return 'text-bg-secondary';
    }
  }

  private salvaCon(richiesta: Observable<unknown>, conferma: string) {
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
        this.erroreForm.set(messaggioErrore(err, 'Non è stato possibile salvare l\'assegnazione.'));
      }
    });
  }

  private apri(tpl: TemplateRef<unknown>) {
    this.erroreForm.set(null);
    this.tentatoInvio.set(false);
    this.salvataggio.set(false);
    this.modalRef = this.modal.open(tpl, { backdrop: 'static' });
  }
}
