import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

// 'Annullato' compare solo al referente: le assegnazioni annullate non arrivano al dipendente
export type StatoAssegnazione = 'Assegnato' | 'InCorso' | 'Completato' | 'Scaduto' | 'Annullato';

// stessa forma di CorsoAssegnato nel backend (src/api/corsi/corso.entity.ts).
// Le date sono stringhe YYYY-MM-DD
export interface CorsoAssegnato {
  id: number;
  titolo: string;
  descrizione: string | null;
  categoria: string;
  durataOre: number;
  obbligatorio: boolean;
  attivo: boolean;
  assegnazioneId: number;
  dataAssegnazione: string;
  dataScadenza: string | null;
  dataCompletamento: string | null;
  stato: StatoAssegnazione;
}

export const STATI: { value: StatoAssegnazione, label: string }[] = [
  { value: 'Assegnato', label: 'Da iniziare' },
  { value: 'InCorso', label: 'In corso' },
  { value: 'Completato', label: 'Completato' },
  { value: 'Scaduto', label: 'Scaduto' },
  { value: 'Annullato', label: 'Annullato' },
];

@Injectable({
  providedIn: 'root',
})
export class CorsiService {
  private http = inject(HttpClient);

  /** Corsi attivi assegnati all'utente corrente. */
  getAssegnati() {
    return this.http.get<CorsoAssegnato[]>('/api/corsi/assegnati');
  }

  getAssegnato(id: number) {
    return this.http.get<CorsoAssegnato>(`/api/corsi/assegnati/${id}`);
  }

  completa(id: number) {
    return this.http.put<CorsoAssegnato>(`/api/corsi/assegnati/${id}/completa`, {});
  }
}

/** Data di oggi in formato YYYY-MM-DD, nel fuso orario locale. */
export function oggiIso(): string {
  return new Date().toLocaleDateString('sv-SE');
}

/** Giorni da oggi alla data indicata (negativi se è già passata). */
export function giorniA(dataIso: string): number {
  const [a, m, g] = dataIso.split('-').map(Number);
  const target = Date.UTC(a, m - 1, g);
  const [oa, om, og] = oggiIso().split('-').map(Number);
  return Math.round((target - Date.UTC(oa, om - 1, og)) / 86_400_000);
}
