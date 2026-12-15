import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { User } from './auth.service';
import { StatoAssegnazione } from './corsi.service';

// API riservate al referente academy (ruolo Admin)

// stessa forma di Corso nel backend (src/api/corsi/corso.entity.ts)
export interface Corso {
  id: number;
  titolo: string;
  descrizione: string | null;
  categoria: string;
  durataOre: number;
  obbligatorio: boolean;
  attivo: boolean;
}

export interface CorsoData {
  titolo: string;
  descrizione?: string;
  categoria: string;
  durataOre: number;
  obbligatorio: boolean;
  attivo?: boolean;
}

// alla creazione il backend richiede almeno un dipendente a cui assegnare il corso
export interface NuovoCorsoData extends CorsoData {
  dipendenti: number[];
  dataScadenza?: string;
}

// stessa forma di Assegnazione nel backend (src/api/assegnazioni/assegnazione.entity.ts)
export interface Assegnazione {
  id: number;
  corsoId: number;
  corsoTitolo: string;
  categoria: string;
  corsoAttivo: boolean;
  obbligatorio: boolean;
  dipendenteId: number;
  dipendenteNome: string;
  dipendenteCognome: string;
  dipendenteEmail: string;
  dataAssegnazione: string;
  dataScadenza: string | null;
  dataCompletamento: string | null;
  stato: StatoAssegnazione;
}

// 'Scaduto' dipende dalla scadenza e 'Annullato' ha la sua operazione: non si impostano con la modifica
export type StatoModificabile = Exclude<StatoAssegnazione, 'Scaduto' | 'Annullato'>;

// stessa forma di StatisticheAcademy nel backend (src/api/statistiche/statistica.entity.ts).
// Ogni assegnazione è contata nel mese in cui è stata assegnata (mese = YYYY-MM); le annullate sono escluse
export interface Conteggio {
  numeroAssegnazioni: number;
  numeroCompletamenti: number;
  /** 0-100 con due decimali (es. 66.67); null se non ci sono assegnazioni. */
  percentualeCompletamento: number | null;
}

export interface StatisticheAcademy {
  totale: Conteggio & { numeroScaduti: number, numeroDipendenti: number };
  /** Tutti i mesi del periodo, anche quelli senza assegnazioni. */
  perMese: (Conteggio & { mese: string })[];
  perCategoria: (Conteggio & { categoria: string })[];
  perMeseCategoria: (Conteggio & { mese: string, categoria: string })[];
}

export interface StatisticheFiltri {
  /** Primo mese incluso (YYYY-MM); vuoto = nessun limite. */
  da: string;
  /** Ultimo mese incluso (YYYY-MM); vuoto = nessun limite. */
  a: string;
  categoria: string;
  dipendenteId: number | null;
}

export interface AssegnazioniFiltri {
  dipendenteId?: number;
  corsoId?: number;
  categoria?: string;
  stato?: StatoAssegnazione;
}

@Injectable({
  providedIn: 'root',
})
export class AcademyAdminService {
  private http = inject(HttpClient);

  // --- catalogo corsi ---

  getCorsi() {
    return this.http.get<Corso[]>('/api/corsi');
  }

  creaCorso(data: NuovoCorsoData) {
    return this.http.post<Corso>('/api/corsi', data);
  }

  aggiornaCorso(id: number, data: CorsoData) {
    return this.http.put<Corso>(`/api/corsi/${id}`, data);
  }

  disattivaCorso(id: number) {
    return this.http.put<Corso>(`/api/corsi/${id}/disattiva`, {});
  }

  eliminaCorso(id: number) {
    return this.http.delete<void>(`/api/corsi/${id}`);
  }

  // --- dipendenti ---

  getUtenti() {
    return this.http.get<User[]>('/api/users');
  }

  // --- assegnazioni ---

  getAssegnazioni(filtri: AssegnazioniFiltri = {}) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filtri)) {
      if (value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<Assegnazione[]>('/api/assegnazioni', { params });
  }

  getStatistiche(filtri: StatisticheFiltri) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filtri)) {
      if (value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<StatisticheAcademy>('/api/statistiche/academy', { params });
  }

  creaAssegnazione(data: { corsoId: number, dipendenteId: number, dataScadenza?: string }) {
    return this.http.post<Assegnazione>('/api/assegnazioni', data);
  }

  aggiornaAssegnazione(id: number, data: { dataScadenza: string | null, stato: StatoModificabile }) {
    return this.http.put<Assegnazione>(`/api/assegnazioni/${id}`, data);
  }

  /** Annulla l'assegnazione: resta nello storico con stato 'Annullato'. */
  annullaAssegnazione(id: number) {
    return this.http.put<Assegnazione>(`/api/assegnazioni/${id}/annulla`, {});
  }
}

/** Messaggio da mostrare per un errore delle API. */
export function messaggioErrore(err: HttpErrorResponse, fallback = 'Operazione non riuscita.'): string {
  if (err.status === 0) {
    return 'Impossibile contattare il server. Riprova più tardi.';
  }
  if (err.status === 403) {
    return 'Operazione riservata al referente academy.';
  }
  return err.error?.message || fallback;
}
