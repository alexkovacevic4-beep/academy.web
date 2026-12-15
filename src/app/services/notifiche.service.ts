import { Injectable, signal } from '@angular/core';

export interface Notifica {
  id: number;
  testo: string;
}

/**
 * Messaggi di conferma dopo un'operazione riuscita (es. "Corso creato").
 * Li mostra il componente app-notifiche, in basso a destra, e si chiudono da soli.
 * Gli errori invece restano vicino al punto in cui sono avvenuti (nel form o sopra l'elenco).
 */
@Injectable({
  providedIn: 'root',
})
export class NotificheService {
  private prossimoId = 1;
  private readonly _notifiche = signal<Notifica[]>([]);
  readonly notifiche = this._notifiche.asReadonly();

  successo(testo: string) {
    this._notifiche.update(list => [...list, { id: this.prossimoId++, testo }]);
  }

  chiudi(id: number) {
    this._notifiche.update(list => list.filter(n => n.id !== id));
  }
}
