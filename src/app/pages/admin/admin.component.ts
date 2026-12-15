import { Component, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { AcademyAdminStore } from './academy-admin.store';
import { CatalogoCorsiComponent } from './catalogo-corsi/catalogo-corsi.component';
import { AssegnazioniComponent } from './assegnazioni/assegnazioni.component';
import { StatisticheComponent } from './statistiche/statistiche.component';
import { DipendentiComponent } from './dipendenti/dipendenti.component';

export type Sezione = 'catalogo' | 'assegnazioni' | 'dipendenti' | 'statistiche';

const SEZIONI: Sezione[] = ['catalogo', 'assegnazioni', 'dipendenti', 'statistiche'];

/** Area referente academy: catalogo, assegnazioni, dipendenti e statistiche (solo Admin). */
@Component({
  selector: 'app-admin',
  imports: [CatalogoCorsiComponent, AssegnazioniComponent, DipendentiComponent, StatisticheComponent],
  providers: [AcademyAdminStore],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent implements OnInit {
  protected store = inject(AcademyAdminStore);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  sezione = signal<Sezione>('catalogo');

  constructor() {
    // la scheda aperta è nell'URL (?sezione=...): così funzionano i link dalla dashboard
    // e dalla sezione Dipendenti (che aggiungono filtri come ?dipendente=5) e il tasto indietro
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const sezione = params.get('sezione') as Sezione;
      this.sezione.set(SEZIONI.includes(sezione) ? sezione : 'catalogo');
    });
  }

  ngOnInit() {
    this.store.load();
  }

  /** Cambio scheda: l'URL perde i filtri della scheda precedente. */
  apri(sezione: Sezione) {
    this.router.navigate([], { relativeTo: this.route, queryParams: { sezione } });
  }
}
