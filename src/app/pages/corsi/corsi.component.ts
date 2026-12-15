import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { CorsiService, CorsoAssegnato, giorniA, oggiIso, StatoAssegnazione, STATI } from '../../services/corsi.service';
import { NotificheService } from '../../services/notifiche.service';

// sezioni principali della pagina
export type Vista = 'tutti' | 'daCompletare' | 'scaduti' | 'completati';

export type FiltroScadenza = '' | 'scaduta' | '7' | '30' | 'nessuna';

@Component({
  selector: 'app-corsi',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './corsi.component.html',
  styleUrl: './corsi.component.css',
})
export class CorsiComponent implements OnInit {
  private corsiSrv = inject(CorsiService);
  private notifiche = inject(NotificheService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  protected readonly viste: { value: Vista, label: string }[] = [
    { value: 'daCompletare', label: 'Da completare' },
    { value: 'scaduti', label: 'Scaduti' },
    { value: 'completati', label: 'Completati' },
    { value: 'tutti', label: 'Tutti' },
  ];
  protected readonly opzioniScadenza: { value: FiltroScadenza, label: string }[] = [
    { value: '', label: 'Qualsiasi scadenza' },
    { value: 'scaduta', label: 'Scadenza passata' },
    { value: '7', label: 'Entro 7 giorni' },
    { value: '30', label: 'Entro 30 giorni' },
    { value: 'nessuna', label: 'Senza scadenza' },
  ];

  corsi = signal<CorsoAssegnato[]>([]);
  loading = signal(true);
  errore = signal<string | null>(null);

  vista = signal<Vista>('daCompletare');
  filtroCategoria = signal('');
  filtroScadenza = signal<FiltroScadenza>('');

  selectedId = signal<number | null>(null);
  // conferma in due passaggi prima di segnare il corso come completato
  confermaCompletamento = signal(false);
  completando = signal(false);
  erroreCompletamento = signal<string | null>(null);

  categorie = computed(() =>
    [...new Set(this.corsi().map(c => c.categoria))].sort((a, b) => a.localeCompare(b, 'it')));

  conteggi = computed(() => {
    const corsi = this.corsi();
    return {
      tutti: corsi.length,
      daCompletare: corsi.filter(c => c.stato !== 'Completato').length,
      scaduti: corsi.filter(c => c.stato === 'Scaduto').length,
      completati: corsi.filter(c => c.stato === 'Completato').length,
    } satisfies Record<Vista, number>;
  });

  filtriAttivi = computed(() => !!(this.filtroCategoria() || this.filtroScadenza()));

  corsiFiltrati = computed(() => {
    const vista = this.vista();
    const categoria = this.filtroCategoria();
    const scadenza = this.filtroScadenza();

    return this.corsi().filter(c =>
      this.inVista(c, vista)
      && (!categoria || c.categoria === categoria)
      && this.matchScadenza(c, scadenza));
  });

  selected = computed(() => this.corsi().find(c => c.id === this.selectedId()) ?? null);

  ngOnInit() {
    // ?id=... apre direttamente il dettaglio di un corso
    const params = this.route.snapshot.queryParams;
    // ?vista=... apre una sezione precisa (link dalla dashboard)
    if (this.viste.some(v => v.value === params['vista'])) {
      this.vista.set(params['vista']);
    }
    const id = Number(params['id']);
    if (id) {
      this.selectedId.set(id);
    }
    this.load();
  }

  load() {
    this.loading.set(true);
    this.errore.set(null);
    this.corsiSrv.getAssegnati().subscribe({
      next: corsi => {
        this.corsi.set(corsi);
        this.loading.set(false);
        // se il corso richiesto non è tra quelli assegnati chiudo il dettaglio
        if (this.selectedId() !== null && !this.selected()) {
          this.seleziona(null);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errore.set(err.status === 0
          ? 'Impossibile contattare il server. Riprova più tardi.'
          : 'Non è stato possibile caricare i corsi.');
      }
    });
  }

  seleziona(corso: CorsoAssegnato | null) {
    this.selectedId.set(corso?.id ?? null);
    this.confermaCompletamento.set(false);
    this.erroreCompletamento.set(null);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { id: corso?.id ?? null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  azzeraFiltri() {
    this.filtroCategoria.set('');
    this.filtroScadenza.set('');
  }

  completa(corso: CorsoAssegnato) {
    this.completando.set(true);
    this.erroreCompletamento.set(null);
    this.corsiSrv.completa(corso.id).subscribe({
      next: aggiornato => {
        this.corsi.update(corsi => corsi.map(c => c.id === aggiornato.id ? aggiornato : c));
        this.completando.set(false);
        this.confermaCompletamento.set(false);
        this.notifiche.successo(`Corso "${aggiornato.titolo}" segnato come completato.`);
      },
      error: (err: HttpErrorResponse) => {
        this.completando.set(false);
        this.confermaCompletamento.set(false);
        if (err.status === 409) {
          // già completato (ad esempio da un'altra scheda): ricarico i dati
          this.load();
        }
        this.erroreCompletamento.set(err.error?.message ?? 'Non è stato possibile completare il corso.');
      }
    });
  }

  // --- helper per il template ---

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

  /** Testo breve sul tempo rimasto, solo per i corsi non completati con scadenza. */
  tempoRimasto(corso: CorsoAssegnato): string | null {
    if (corso.stato === 'Completato' || !corso.dataScadenza) {
      return null;
    }
    const giorni = giorniA(corso.dataScadenza);
    if (giorni < 0) return `scaduto da ${-giorni} ${-giorni === 1 ? 'giorno' : 'giorni'}`;
    if (giorni === 0) return 'scade oggi';
    if (giorni === 1) return 'scade domani';
    return `tra ${giorni} giorni`;
  }

  inScadenza(corso: CorsoAssegnato) {
    return corso.stato !== 'Completato' && corso.stato !== 'Scaduto'
      && !!corso.dataScadenza && giorniA(corso.dataScadenza) <= 7;
  }

  private inVista(c: CorsoAssegnato, vista: Vista) {
    switch (vista) {
      case 'daCompletare': return c.stato !== 'Completato';
      case 'scaduti': return c.stato === 'Scaduto';
      case 'completati': return c.stato === 'Completato';
      default: return true;
    }
  }

  private matchScadenza(c: CorsoAssegnato, filtro: FiltroScadenza) {
    switch (filtro) {
      case '': return true;
      case 'nessuna': return !c.dataScadenza;
      case 'scaduta': return !!c.dataScadenza && c.dataScadenza < oggiIso();
      default: {
        if (!c.dataScadenza) return false;
        const giorni = giorniA(c.dataScadenza);
        return giorni >= 0 && giorni <= Number(filtro);
      }
    }
  }
}
