import { ComponentFixture, TestBed } from '@angular/core/testing';
import { computed, signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { DashboardComponent } from './dashboard.component';
import { AuthService, User } from '../../services/auth.service';
import { CorsoAssegnato } from '../../services/corsi.service';
import { ASSEGNAZIONI, CORSI } from '../admin/admin-test-data';

const giorno = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('sv-SE');
};

const corso = (id: number, extra: Partial<CorsoAssegnato>): CorsoAssegnato => ({
  id, titolo: `Corso ${id}`, descrizione: null, categoria: 'Sicurezza', durataOre: 4,
  obbligatorio: false, attivo: true, assegnazioneId: id, dataAssegnazione: giorno(-30),
  dataScadenza: null, dataCompletamento: null, stato: 'Assegnato', ...extra,
});

const MIEI_CORSI = [
  corso(1, { dataScadenza: giorno(3), obbligatorio: true }),
  corso(2, { stato: 'Scaduto', dataScadenza: giorno(-4) }),
  corso(3, { stato: 'Completato', dataCompletamento: giorno(-1) }),
  corso(4, { stato: 'InCorso' }),
];

function setup(ruolo: User['ruolo']) {
  const user = signal<User>({ id: 10, nome: 'Mario', cognome: 'Rossi', email: 'mario@example.com', ruolo });
  TestBed.configureTestingModule({
    imports: [DashboardComponent],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
      { provide: AuthService, useValue: {
        currentUser: user,
        isAuthenticated: computed(() => true),
        isAdmin: computed(() => user().ruolo === 'Admin'),
      } },
    ],
  });
  const fixture = TestBed.createComponent(DashboardComponent);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  return { fixture, http, component: fixture.componentInstance };
}

describe('DashboardComponent', () => {
  it('per un utente mostra il riepilogo dei suoi corsi e non quello dell\'academy', async () => {
    const { fixture, http, component } = setup('Utente');
    http.expectOne('/api/corsi/assegnati').flush(MIEI_CORSI);
    http.expectNone('/api/assegnazioni');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.mioRiepilogo()).toEqual({
      totale: 4, completati: 1, daCompletare: 3, scaduti: 1, inScadenza: 1, obbligatoriDaCompletare: 1, percentuale: 25,
    });
    // prima lo scaduto, poi per scadenza, infine senza scadenza
    expect(component.prossimiCorsi().map(c => c.id)).toEqual([2, 1, 4]);

    const testo: string = fixture.nativeElement.textContent;
    expect(testo).toContain('Mario');
    expect(testo).toContain('La mia formazione');
    expect(testo).not.toContain('Andamento dell\'academy');
    expect(testo).not.toContain('Assegna corso');
  });

  it('per l\'admin mostra anche il riepilogo dell\'academy', async () => {
    const { fixture, http, component } = setup('Admin');
    http.expectOne('/api/corsi/assegnati').flush([]);
    http.expectOne('/api/corsi').flush(CORSI);
    http.expectOne('/api/assegnazioni').flush(ASSEGNAZIONI);
    await fixture.whenStable();
    fixture.detectChanges();

    const r = component.adminRiepilogo();
    expect(r.corsiAttivi).toBe(2);
    expect(r.corsiDisattivati).toBe(1);
    expect(r.perStato).toEqual({ Assegnato: 1, InCorso: 0, Completato: 1, Scaduto: 1, Annullato: 0 });
    expect(component.assegnazioniScadute().map(a => a.id)).toEqual([102]);

    const testo: string = fixture.nativeElement.textContent;
    expect(testo).toContain('Andamento dell\'academy');
    expect(testo).toContain('assegnazione scaduta da sollecitare');
    expect(testo).toContain('Assegna corso');
    expect(testo).toContain('Non hai corsi assegnati');
  });
});
