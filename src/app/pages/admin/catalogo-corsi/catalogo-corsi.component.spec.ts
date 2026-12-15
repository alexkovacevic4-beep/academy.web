import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

import { CatalogoCorsiComponent } from './catalogo-corsi.component';
import { AcademyAdminStore } from '../academy-admin.store';
import { CORSI, flushDatiIniziali } from '../admin-test-data';
import { NotificheService } from '../../../services/notifiche.service';

describe('CatalogoCorsiComponent', () => {
  let component: CatalogoCorsiComponent;
  let fixture: ComponentFixture<CatalogoCorsiComponent>;
  let http: HttpTestingController;
  let notifiche: NotificheService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CatalogoCorsiComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), AcademyAdminStore],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    notifiche = TestBed.inject(NotificheService);
    TestBed.inject(AcademyAdminStore).load();
    flushDatiIniziali(http);
    // finestra finta: quella vera lascerebbe animazioni in corso a fine test
    vi.spyOn(TestBed.inject(NgbModal), 'open').mockReturnValue({ close: () => {} } as NgbModalRef);

    fixture = TestBed.createComponent(CatalogoCorsiComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  const compila = () => component.form.patchValue({
    titolo: 'Power BI', descrizione: '', categoria: 'Informatica', durataOre: 8, obbligatorio: false,
  });

  it('crea un corso senza assegnarlo e mostra il messaggio di conferma', () => {
    component.nuovo();
    compila();
    // una scadenza nel passato non blocca il salvataggio se non si assegna a nessuno
    component.form.controls.dataScadenza.setValue('2000-01-01');
    component.salva();

    const req = http.expectOne({ method: 'POST', url: '/api/corsi' });
    expect(req.request.body).toEqual({
      titolo: 'Power BI', descrizione: undefined, categoria: 'Informatica', durataOre: 8, obbligatorio: false,
      dipendenti: [], dataScadenza: undefined,
    });
    req.flush({ id: 9, titolo: 'Power BI', descrizione: null, categoria: 'Informatica', durataOre: 8, obbligatorio: false, attivo: true });

    expect(notifiche.notifiche().map(n => n.testo)).toEqual(['Corso "Power BI" creato.']);
    // nessuna assegnazione da ricaricare
    http.verify();
  });

  it('crea un corso assegnandolo ai dipendenti scelti', () => {
    component.nuovo();
    compila();
    component.toggleDipendente(10);
    component.toggleDipendente(11);
    component.salva();

    const req = http.expectOne({ method: 'POST', url: '/api/corsi' });
    expect(req.request.body.dipendenti).toEqual([10, 11]);
    req.flush({ id: 9, titolo: 'Power BI', descrizione: null, categoria: 'Informatica', durataOre: 8, obbligatorio: false, attivo: true });
    // dopo la creazione il catalogo ricarica le assegnazioni del nuovo corso
    http.expectOne('/api/assegnazioni').flush([]);

    expect(notifiche.notifiche().at(-1)?.testo).toBe('Corso "Power BI" creato e assegnato a 2 dipendenti.');
  });

  it('non mostra la conferma se il salvataggio fallisce', () => {
    component.modifica(CORSI[0]);
    component.salva();
    http.expectOne({ method: 'PUT', url: '/api/corsi/1' })
      .flush({ message: 'Errore' }, { status: 500, statusText: 'Server Error' });

    expect(notifiche.notifiche()).toEqual([]);
    expect(component.erroreForm()).toBeTruthy();
  });
});
