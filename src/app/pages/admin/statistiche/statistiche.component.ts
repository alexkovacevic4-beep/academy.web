import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { AcademyAdminStore } from '../academy-admin.store';
import {
  AcademyAdminService, messaggioErrore, StatisticheAcademy, StatisticheFiltri
} from '../../../services/academy-admin.service';
import { DipendentePickerComponent } from '../dipendente-picker/dipendente-picker.component';

export type ModalitaPeriodo = 'tutto' | 'mese' | 'intervallo';
export type Raggruppamento = 'mese' | 'categoria' | 'meseCategoria';

/** Riepilogo e statistiche: assegnati, completati e percentuale per mese e categoria (calcolati dal backend). */
@Component({
  selector: 'app-statistiche',
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, DipendentePickerComponent],
  templateUrl: './statistiche.component.html',
  styleUrl: './statistiche.component.css',
})
export class StatisticheComponent {
  protected store = inject(AcademyAdminStore);
  private api = inject(AcademyAdminService);

  protected readonly raggruppamenti: { value: Raggruppamento, label: string }[] = [
    { value: 'mese', label: 'Per mese' },
    { value: 'categoria', label: 'Per categoria' },
    { value: 'meseCategoria', label: 'Mese e categoria' },
  ];

  // --- filtri ---
  modalita = signal<ModalitaPeriodo>('tutto');
  /** Mese scelto con la modalità "mese" (YYYY-MM). */
  mese = signal(new Date().toLocaleDateString('sv-SE').slice(0, 7));
  da = signal('');
  a = signal('');
  categoria = signal('');
  dipendenteId = signal<number | null>(null);

  raggruppamento = signal<Raggruppamento>('mese');

  filtri = computed<StatisticheFiltri>(() => {
    const modalita = this.modalita();
    // nell'intervallo, se gli estremi sono invertiti li scambio
    const [da, a] = [this.da(), this.a()].sort((x, y) => !x || !y ? 0 : x.localeCompare(y));
    return {
      da: modalita === 'mese' ? this.mese() : modalita === 'intervallo' ? da : '',
      a: modalita === 'mese' ? this.mese() : modalita === 'intervallo' ? a : '',
      categoria: this.categoria(),
      dipendenteId: this.dipendenteId(),
    };
  });

  /** Ultime statistiche ricevute: restano visibili mentre arrivano quelle dei nuovi filtri. */
  statistiche = signal<StatisticheAcademy | null>(null);
  loading = signal(false);
  errore = signal<string | null>(null);

  constructor() {
    // ?dipendente=5 preimposta il filtro (link dalla sezione Dipendenti)
    const dipendente = Number(inject(ActivatedRoute).snapshot.queryParamMap.get('dipendente'));
    if (this.store.utenti().some(u => u.id === dipendente)) {
      this.dipendenteId.set(dipendente);
    }

    // nuova richiesta quando cambiano i filtri o le assegnazioni (es. dopo "Aggiorna" o una nuova assegnazione);
    // switchMap scarta la risposta di una richiesta superata
    const richiesta = computed(() => ({ filtri: this.filtri(), assegnazioni: this.store.assegnazioni() }));
    toObservable(richiesta).pipe(
      tap(() => {
        this.loading.set(true);
        this.errore.set(null);
      }),
      // l'errore è gestito dentro lo switchMap, così le richieste successive continuano a funzionare
      switchMap(({ filtri }) => this.api.getStatistiche(filtri).pipe(
        catchError((err: HttpErrorResponse) => {
          this.errore.set(messaggioErrore(err, 'Impossibile caricare le statistiche.'));
          return of(null);
        }),
      )),
      takeUntilDestroyed(),
    ).subscribe(statistiche => {
      this.statistiche.set(statistiche);
      this.loading.set(false);
    });
  }

  filtriAttivi = computed(() =>
    this.modalita() !== 'tutto' || !!this.categoria() || this.dipendenteId() !== null);

  dipendenteScelto = computed(() => this.store.utenti().find(u => u.id === this.dipendenteId()) ?? null);

  azzeraFiltri() {
    this.modalita.set('tutto');
    this.da.set('');
    this.a.set('');
    this.categoria.set('');
    this.dipendenteId.set(null);
  }

  /** Data del primo giorno del mese, per formattare "YYYY-MM" con il DatePipe. */
  primoDelMese(mese: string) {
    return `${mese}-01`;
  }
}
