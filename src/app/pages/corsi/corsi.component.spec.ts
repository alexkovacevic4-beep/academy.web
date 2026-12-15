import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { CorsiComponent } from './corsi.component';
import { CorsoAssegnato, oggiIso } from '../../services/corsi.service';
import { NotificheService } from '../../services/notifiche.service';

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

describe('CorsiComponent', () => {
  let component: CorsiComponent;
  let fixture: ComponentFixture<CorsiComponent>;
  let http: HttpTestingController;

  const dati = [
    corso(1, { dataScadenza: giorno(5) }),
    corso(2, { categoria: 'Informatica', stato: 'Scaduto', dataScadenza: giorno(-2) }),
    corso(3, { stato: 'Completato', dataCompletamento: oggiIso(), dataScadenza: giorno(-1) }),
    corso(4, { stato: 'InCorso', categoria: 'Informatica' }),
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CorsiComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CorsiComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/corsi/assegnati').flush(dati);
    await fixture.whenStable();
  });

  it('mostra di default i corsi da completare', () => {
    expect(component.corsiFiltrati().map(c => c.id)).toEqual([1, 2, 4]);
    expect(component.conteggi()).toEqual({ tutti: 4, daCompletare: 3, scaduti: 1, completati: 1 });
  });

  it('separa completati e scaduti', () => {
    component.vista.set('completati');
    expect(component.corsiFiltrati().map(c => c.id)).toEqual([3]);
    component.vista.set('scaduti');
    expect(component.corsiFiltrati().map(c => c.id)).toEqual([2]);
  });

  it('filtra per categoria e scadenza', () => {
    component.vista.set('tutti');
    component.filtroCategoria.set('Informatica');
    expect(component.corsiFiltrati().map(c => c.id)).toEqual([2, 4]);
    component.vista.set('scaduti');
    expect(component.corsiFiltrati().map(c => c.id)).toEqual([2]);
    component.vista.set('tutti');

    component.azzeraFiltri();
    component.filtroScadenza.set('7');
    expect(component.corsiFiltrati().map(c => c.id)).toEqual([1]);
    component.filtroScadenza.set('nessuna');
    expect(component.corsiFiltrati().map(c => c.id)).toEqual([4]);
  });

  it('segna un corso come completato', () => {
    component.seleziona(component.corsi()[0]);
    component.completa(component.corsi()[0]);
    http.expectOne({ method: 'PUT', url: '/api/corsi/assegnati/1/completa' })
      .flush({ ...dati[0], stato: 'Completato', dataCompletamento: oggiIso() });
    expect(component.selected()?.stato).toBe('Completato');
    expect(component.conteggi().completati).toBe(2);
    expect(TestBed.inject(NotificheService).notifiche().map(n => n.testo))
      .toEqual(['Corso "Corso 1" segnato come completato.']);
  });
});
