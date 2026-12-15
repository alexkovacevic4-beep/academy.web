import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

import { AssegnazioniComponent } from './assegnazioni.component';
import { AcademyAdminStore } from '../academy-admin.store';
import { ASSEGNAZIONI, flushDatiIniziali } from '../admin-test-data';

describe('AssegnazioniComponent', () => {
  let component: AssegnazioniComponent;
  let fixture: ComponentFixture<AssegnazioniComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssegnazioniComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), AcademyAdminStore],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AcademyAdminStore).load();
    flushDatiIniziali(http);

    fixture = TestBed.createComponent(AssegnazioniComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('filtra per dipendente, corso, categoria e stato', () => {
    expect(component.assegnazioniFiltrate().length).toBe(3);

    component.filtroDipendente.set(10);
    expect(component.assegnazioniFiltrate().map(a => a.id)).toEqual([100, 102]);

    component.filtroCategoria.set('Informatica');
    expect(component.assegnazioniFiltrate().map(a => a.id)).toEqual([102]);

    component.azzeraFiltri();
    component.filtroCorso.set(1);
    component.filtroStato.set('Completato');
    expect(component.assegnazioniFiltrate().map(a => a.id)).toEqual([101]);
  });

  it('segnala se il dipendente ha già il corso aperto', () => {
    component.nuovaForm.setValue({ corsoId: 1, dipendenteId: 10, dataScadenza: '' });
    expect(component.giaAssegnato()).toBe(true);
    // per Anna il corso 1 è già completato: si può riassegnare
    component.nuovaForm.setValue({ corsoId: 1, dipendenteId: 11, dataScadenza: '' });
    expect(component.giaAssegnato()).toBe(false);
  });

  it('dopo un annullamento si può riassegnare lo stesso corso', () => {
    TestBed.inject(AcademyAdminStore).assegnazioni.update(list =>
      list.map(a => a.id === ASSEGNAZIONI[0].id ? { ...a, stato: 'Annullato' } : a));
    component.nuovaForm.setValue({ corsoId: 1, dipendenteId: 10, dataScadenza: '' });
    expect(component.giaAssegnato()).toBe(false);
  });

  it('crea una nuova assegnazione', () => {
    component.nuovaForm.setValue({ corsoId: 2, dipendenteId: 11, dataScadenza: '' });
    component.salvaNuova();
    const req = http.expectOne({ method: 'POST', url: '/api/assegnazioni' });
    expect(req.request.body).toEqual({ corsoId: 2, dipendenteId: 11, dataScadenza: undefined });
  });

  it('legge dipendente e stato dall\'URL e con nuova=1 apre il modulo', async () => {
    const route = TestBed.inject(ActivatedRoute);
    route.snapshot.queryParamMap; // inizializza lo snapshot
    vi.spyOn(route.snapshot, 'queryParamMap', 'get')
      .mockReturnValue(convertToParamMap({ dipendente: '11', stato: 'Completato', nuova: '1' }));
    // finestra finta: quella vera lascerebbe animazioni in corso a fine test
    const apri = vi.spyOn(TestBed.inject(NgbModal), 'open').mockReturnValue({} as NgbModalRef);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const f = TestBed.createComponent(AssegnazioniComponent);
    await f.whenStable();
    const c = f.componentInstance;

    expect(c.filtroDipendente()).toBe(11);
    expect(c.filtroStato()).toBe('Completato');
    expect(apri).toHaveBeenCalledTimes(1);
    // il modulo propone il dipendente filtrato
    expect(c.nuovaForm.controls.dipendenteId.value).toBe(11);
    // il parametro "nuova" viene tolto dall'URL
    expect(navigate.mock.calls[0][1]?.queryParams).toEqual({ nuova: null });
  });
});
