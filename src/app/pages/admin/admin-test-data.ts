import { HttpTestingController } from '@angular/common/http/testing';
import { Assegnazione, Corso } from '../../services/academy-admin.service';
import { User } from '../../services/auth.service';

// dati di prova condivisi dai test dell'area referente

export const CORSI: Corso[] = [
  { id: 1, titolo: 'Antincendio', descrizione: null, categoria: 'Sicurezza', durataOre: 4, obbligatorio: true, attivo: true },
  { id: 2, titolo: 'Excel avanzato', descrizione: 'Tabelle pivot', categoria: 'Informatica', durataOre: 8, obbligatorio: false, attivo: true },
  { id: 3, titolo: 'Privacy', descrizione: null, categoria: 'Normativa', durataOre: 2, obbligatorio: true, attivo: false },
];

export const UTENTI: User[] = [
  { id: 10, nome: 'Mario', cognome: 'Rossi', email: 'mario@example.com', ruolo: 'Utente' },
  { id: 11, nome: 'Anna', cognome: 'Bianchi', email: 'anna@example.com', ruolo: 'Utente' },
];

const assegnazione = (id: number, corso: Corso, utente: User, extra: Partial<Assegnazione> = {}): Assegnazione => ({
  id, corsoId: corso.id, corsoTitolo: corso.titolo, categoria: corso.categoria, corsoAttivo: corso.attivo,
  obbligatorio: corso.obbligatorio, dipendenteId: utente.id, dipendenteNome: utente.nome,
  dipendenteCognome: utente.cognome, dipendenteEmail: utente.email, dataAssegnazione: '2026-12-01',
  dataScadenza: null, dataCompletamento: null, stato: 'Assegnato', ...extra,
});

export const ASSEGNAZIONI: Assegnazione[] = [
  assegnazione(100, CORSI[0], UTENTI[0]),
  assegnazione(101, CORSI[0], UTENTI[1], { stato: 'Completato', dataCompletamento: '2026-12-10' }),
  assegnazione(102, CORSI[1], UTENTI[0], { stato: 'Scaduto', dataScadenza: '2026-12-05' }),
];

export function flushDatiIniziali(http: HttpTestingController) {
  http.expectOne('/api/corsi').flush(CORSI);
  http.expectOne('/api/users').flush(UTENTI);
  http.expectOne('/api/assegnazioni').flush(ASSEGNAZIONI);
}
