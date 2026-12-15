import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, Observable, tap } from 'rxjs';
import { User } from '../../services/auth.service';
import {
  AcademyAdminService, Assegnazione, Corso, CorsoData, messaggioErrore, NuovoCorsoData, StatoModificabile
} from '../../services/academy-admin.service';

/**
 * Stato condiviso dell'area referente academy (catalogo, dipendenti, assegnazioni).
 * Fornito da AdminComponent, così le due sezioni restano allineate:
 * ad esempio creando un corso compaiono subito anche le sue assegnazioni.
 */
@Injectable()
export class AcademyAdminStore {
  private api = inject(AcademyAdminService);

  corsi = signal<Corso[]>([]);
  utenti = signal<User[]>([]);
  assegnazioni = signal<Assegnazione[]>([]);

  loading = signal(false);
  errore = signal<string | null>(null);

  categorie = computed(() =>
    [...new Set(this.corsi().map(c => c.categoria))].sort((a, b) => a.localeCompare(b, 'it')));

  corsiAttivi = computed(() => this.corsi().filter(c => c.attivo));
  /** Utenti con ruolo Utente (esclusi i referenti). */
  dipendenti = computed(() => this.utenti().filter(u => u.ruolo === 'Utente'));

  /** Numero di assegnazioni per corso: un corso con assegnazioni non si può eliminare. */
  assegnazioniPerCorso = computed(() => {
    const conteggio = new Map<number, number>();
    for (const a of this.assegnazioni()) {
      conteggio.set(a.corsoId, (conteggio.get(a.corsoId) ?? 0) + 1);
    }
    return conteggio;
  });

  load() {
    this.loading.set(true);
    this.errore.set(null);
    forkJoin({
      corsi: this.api.getCorsi(),
      utenti: this.api.getUtenti(),
      assegnazioni: this.api.getAssegnazioni(),
    }).subscribe({
      next: ({ corsi, utenti, assegnazioni }) => {
        this.corsi.set(corsi);
        this.utenti.set(utenti);
        this.assegnazioni.set(assegnazioni);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errore.set(messaggioErrore(err, 'Non è stato possibile caricare i dati.'));
      }
    });
  }

  // --- corsi ---

  creaCorso(data: NuovoCorsoData): Observable<Corso> {
    return this.api.creaCorso(data).pipe(
      tap(corso => {
        this.corsi.update(corsi => ordinaCorsi([...corsi, corso]));
        // se il corso è stato assegnato subito ai dipendenti ricarico le assegnazioni
        if (data.dipendenti.length > 0) {
          this.ricaricaAssegnazioni();
        }
      })
    );
  }

  aggiornaCorso(id: number, data: CorsoData): Observable<Corso> {
    return this.api.aggiornaCorso(id, data).pipe(
      tap(corso => this.sostituisciCorso(corso))
    );
  }

  disattivaCorso(id: number): Observable<Corso> {
    return this.api.disattivaCorso(id).pipe(tap(corso => this.sostituisciCorso(corso)));
  }

  riattivaCorso(corso: Corso): Observable<Corso> {
    return this.aggiornaCorso(corso.id, {
      titolo: corso.titolo,
      descrizione: corso.descrizione ?? undefined,
      categoria: corso.categoria,
      durataOre: corso.durataOre,
      obbligatorio: corso.obbligatorio,
      attivo: true,
    });
  }

  eliminaCorso(id: number): Observable<void> {
    return this.api.eliminaCorso(id).pipe(
      tap(() => this.corsi.update(corsi => corsi.filter(c => c.id !== id)))
    );
  }

  // --- assegnazioni ---

  creaAssegnazione(data: { corsoId: number, dipendenteId: number, dataScadenza?: string }): Observable<Assegnazione> {
    return this.api.creaAssegnazione(data).pipe(
      tap(() => this.ricaricaAssegnazioni())
    );
  }

  aggiornaAssegnazione(id: number, data: { dataScadenza: string | null, stato: StatoModificabile }): Observable<Assegnazione> {
    return this.api.aggiornaAssegnazione(id, data).pipe(
      tap(aggiornata => this.assegnazioni.update(list => list.map(a => a.id === id ? aggiornata : a)))
    );
  }

  annullaAssegnazione(id: number): Observable<Assegnazione> {
    return this.api.annullaAssegnazione(id).pipe(
      tap(annullata => this.assegnazioni.update(list => list.map(a => a.id === id ? annullata : a)))
    );
  }

  ricaricaAssegnazioni() {
    this.api.getAssegnazioni().subscribe({
      next: assegnazioni => this.assegnazioni.set(assegnazioni),
      error: (err: HttpErrorResponse) =>
        this.errore.set(messaggioErrore(err, 'Non è stato possibile aggiornare le assegnazioni.')),
    });
  }

  private sostituisciCorso(corso: Corso) {
    this.corsi.update(corsi => ordinaCorsi(corsi.map(c => c.id === corso.id ? corso : c)));
    // titolo, categoria e stato attivo compaiono anche nelle assegnazioni
    this.assegnazioni.update(list => list.map(a => a.corsoId !== corso.id ? a : {
      ...a,
      corsoTitolo: corso.titolo,
      categoria: corso.categoria,
      corsoAttivo: corso.attivo,
      obbligatorio: corso.obbligatorio,
    }));
  }
}

const ordinaCorsi = (corsi: Corso[]) => [...corsi].sort((a, b) => a.titolo.localeCompare(b.titolo, 'it'));
