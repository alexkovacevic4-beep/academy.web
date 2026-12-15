import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { DipendentiComponent } from './dipendenti.component';
import { AcademyAdminStore } from '../academy-admin.store';
import { ASSEGNAZIONI, flushDatiIniziali, UTENTI } from '../admin-test-data';

describe('DipendentiComponent', () => {
  let component: DipendentiComponent;
  let fixture: ComponentFixture<DipendentiComponent>;
  let store: AcademyAdminStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DipendentiComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), AcademyAdminStore],
    }).compileComponents();

    store = TestBed.inject(AcademyAdminStore);
    store.load();
    flushDatiIniziali(TestBed.inject(HttpTestingController));
    // un referente e un'assegnazione annullata, che non deve essere contata
    store.utenti.update(list => [...list,
      { id: 12, nome: 'Laura', cognome: 'Contì', email: 'laura@example.com', ruolo: 'Admin' }]);
    store.assegnazioni.update(list => [...list, { ...ASSEGNAZIONI[1], id: 103, dipendenteId: 10, stato: 'Annullato' }]);

    fixture = TestBed.createComponent(DipendentiComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('calcola il riepilogo dei corsi di ogni dipendente, escluse le annullate', () => {
    const [mario, anna] = component.righe();
    expect(mario).toEqual(
      { utente: UTENTI[0], assegnati: 2, completati: 0, daCompletare: 1, scaduti: 1, percentuale: 0 });
    expect(anna).toEqual(
      { utente: UTENTI[1], assegnati: 1, completati: 1, daCompletare: 0, scaduti: 0, percentuale: 100 });
    expect(component.righe()[2].percentuale).toBeNull();
  });

  it('filtra per ruolo, ricerca e corsi scaduti', () => {
    // di base solo i dipendenti
    expect(component.righeFiltrate().map(r => r.utente.id)).toEqual([10, 11]);

    component.ruolo.set('');
    expect(component.righeFiltrate().length).toBe(3);

    // più parole, senza distinguere maiuscole e accenti
    component.ricerca.set('laura CONTI');
    expect(component.righeFiltrate().map(r => r.utente.id)).toEqual([12]);

    component.azzeraFiltri();
    component.soloScaduti.set(true);
    expect(component.righeFiltrate().map(r => r.utente.id)).toEqual([10]);
  });

  it('collega ogni dipendente alle sue assegnazioni, statistiche e a una nuova assegnazione', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('tbody tr').length).toBe(2);

    const link = [...el.querySelectorAll<HTMLAnchorElement>('tbody tr:first-child a')].map(a => a.getAttribute('href'));
    expect(link).toEqual([
      '/admin?sezione=assegnazioni&dipendente=10',
      '/admin?sezione=statistiche&dipendente=10',
      '/admin?sezione=assegnazioni&dipendente=10&nuova=1',
    ]);
  });
});
