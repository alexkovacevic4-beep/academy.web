import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AcademyAdminStore } from '../academy-admin.store';
import { User } from '../../../services/auth.service';
import { corrispondeRicerca } from '../dipendente-picker/dipendente-picker.component';

export type FiltroRuolo = 'Utente' | 'Admin' | '';

/** Riga dell'elenco: l'utente con il riepilogo dei suoi corsi (assegnazioni annullate escluse). */
export interface RigaDipendente {
  utente: User;
  assegnati: number;
  completati: number;
  /** Da iniziare o in corso, con la scadenza non ancora passata. */
  daCompletare: number;
  scaduti: number;
  /** Percentuale di completamento 0-100, null se non ha corsi assegnati. */
  percentuale: number | null;
}

/** Elenco dei dipendenti con l'andamento della loro formazione. */
@Component({
  selector: 'app-dipendenti',
  imports: [RouterLink],
  templateUrl: './dipendenti.component.html',
  styleUrl: './dipendenti.component.css',
})
export class DipendentiComponent {
  protected store = inject(AcademyAdminStore);

  // --- filtri ---
  ricerca = signal('');
  ruolo = signal<FiltroRuolo>('Utente');
  soloScaduti = signal(false);

  filtriAttivi = computed(() => !!this.ricerca().trim() || this.ruolo() !== 'Utente' || this.soloScaduti());

  /** Tutti gli utenti con i conteggi, nell'ordine dell'API (cognome, nome). */
  righe = computed<RigaDipendente[]>(() => {
    const perUtente = new Map<number, RigaDipendente>();
    for (const utente of this.store.utenti()) {
      perUtente.set(utente.id, { utente, assegnati: 0, completati: 0, daCompletare: 0, scaduti: 0, percentuale: null });
    }
    for (const a of this.store.assegnazioni()) {
      const riga = perUtente.get(a.dipendenteId);
      if (!riga || a.stato === 'Annullato') continue;
      riga.assegnati++;
      if (a.stato === 'Completato') riga.completati++;
      else if (a.stato === 'Scaduto') riga.scaduti++;
      else riga.daCompletare++;
    }
    for (const riga of perUtente.values()) {
      riga.percentuale = riga.assegnati ? Math.round(riga.completati / riga.assegnati * 100) : null;
    }
    return [...perUtente.values()];
  });

  righeFiltrate = computed(() => {
    const ricerca = this.ricerca().trim();
    const ruolo = this.ruolo();
    const soloScaduti = this.soloScaduti();
    return this.righe().filter(r =>
      (!ruolo || r.utente.ruolo === ruolo)
      && (!soloScaduti || r.scaduti > 0)
      && (!ricerca || corrispondeRicerca(r.utente, ricerca)));
  });

  azzeraFiltri() {
    this.ricerca.set('');
    this.ruolo.set('Utente');
    this.soloScaduti.set(false);
  }

  /** Iniziali per l'avatar, come nel menu utente. */
  iniziali(u: User) {
    return `${u.nome.charAt(0)}${u.cognome.charAt(0)}`.toUpperCase();
  }
}
