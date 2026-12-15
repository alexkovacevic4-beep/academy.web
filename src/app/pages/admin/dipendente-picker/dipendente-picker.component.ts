import { Component, computed, effect, input, model, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbHighlight, NgbTypeahead } from '@ng-bootstrap/ng-bootstrap';
import { debounceTime, distinctUntilChanged, map, merge, Observable, Subject } from 'rxjs';
import { User } from '../../../services/auth.service';

// quanti dipendenti mostrare al massimo nell'elenco dei suggerimenti
const MAX_RISULTATI = 50;

/** Testo senza maiuscole né accenti, per una ricerca più tollerante. */
const normalizza = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * true se l'utente corrisponde alla ricerca: ogni parola scritta deve comparire
 * nel nome, nel cognome o nell'email (senza distinguere maiuscole e accenti).
 */
export function corrispondeRicerca(u: User, termine: string): boolean {
  const parole = normalizza(termine).split(/\s+/).filter(Boolean);
  const testo = normalizza(`${u.nome} ${u.cognome} ${u.email}`);
  return parole.every(p => testo.includes(p));
}

/**
 * Campo per scegliere un dipendente scrivendo il nome: mentre si scrive l'elenco si restringe.
 * Cerca per nome, cognome ed email; più parole devono comparire tutte ("ros mar" trova Mario Rossi).
 * Cliccando sul campo vuoto l'elenco mostra tutti, come una select.
 *
 * Uso: <app-dipendente-picker [utenti]="..." [(value)]="dipendenteId" />  (value = id oppure null)
 */
@Component({
  selector: 'app-dipendente-picker',
  imports: [FormsModule, NgbTypeahead, NgbHighlight],
  templateUrl: './dipendente-picker.component.html',
  styleUrl: './dipendente-picker.component.css',
  // lo stile serve anche al popup dei suggerimenti, che non è dentro la vista del componente
  encapsulation: ViewEncapsulation.None,
})
export class DipendentePickerComponent {
  utenti = input.required<User[]>();
  /** Id del dipendente scelto, null se nessuno. */
  value = model<number | null>(null);

  inputId = input<string>();
  placeholder = input('Cerca dipendente…');
  small = input(false);
  invalid = input(false);

  private typeahead = viewChild.required(NgbTypeahead);

  /** Contenuto del campo: il dipendente scelto oppure il testo che si sta scrivendo. */
  testo = signal<User | string>('');

  private selezionato = computed(() => this.utenti().find(u => u.id === this.value()) ?? null);
  private apri$ = new Subject<string>();

  constructor() {
    // se il valore cambia da fuori (filtri azzerati, form reimpostato) aggiorno il testo del campo
    effect(() => {
      const scelto = this.selezionato();
      untracked(() => {
        const t = this.testo();
        if (scelto && (typeof t === 'string' || t.id !== scelto.id)) {
          this.testo.set(scelto);
        } else if (!scelto && typeof t !== 'string') {
          this.testo.set('');
        }
      });
    });
  }

  cerca = (testo$: Observable<string>) =>
    merge(testo$.pipe(debounceTime(150), distinctUntilChanged()), this.apri$).pipe(
      map(termine => this.filtra(termine))
    );

  // riceve anche il testo scritto (o '' quando il campo viene svuotato), che va lasciato com'è
  formatta = (u: User | string) => typeof u === 'string' ? u : `${u.cognome} ${u.nome}`;

  /** Apre l'elenco completo al click o al focus, come una select. */
  apri() {
    if (!this.typeahead().isPopupOpen()) {
      this.apri$.next('');
    }
  }

  cambiaTesto(valore: User | string | undefined) {
    this.testo.set(valore ?? '');
    if (valore && typeof valore !== 'string') {
      this.value.set(valore.id); // scelto dall'elenco
    } else if (!valore || !valore.trim()) {
      this.value.set(null); // campo svuotato
    }
  }

  /** Uscendo dal campo con un testo a metà si torna al dipendente scelto (o al campo vuoto). */
  esci() {
    const t = this.testo();
    if (typeof t === 'string') {
      this.testo.set(t.trim() ? (this.selezionato() ?? '') : '');
      if (!t.trim()) {
        this.value.set(null);
      }
    }
  }

  svuota() {
    this.testo.set('');
    this.value.set(null);
  }

  private filtra(termine: string): User[] {
    return this.utenti()
      .filter(u => corrispondeRicerca(u, termine))
      .slice(0, MAX_RISULTATI);
  }
}
