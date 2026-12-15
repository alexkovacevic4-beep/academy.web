import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AdminComponent } from './admin.component';
import { AcademyAdminStore } from './academy-admin.store';
import { ASSEGNAZIONI, CORSI, flushDatiIniziali } from './admin-test-data';

describe('AdminComponent', () => {
  let fixture: ComponentFixture<AdminComponent>;
  let http: HttpTestingController;
  let store: AcademyAdminStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    store = fixture.debugElement.injector.get(AcademyAdminStore);
    flushDatiIniziali(http);
    await fixture.whenStable();
  });

  it('carica catalogo, dipendenti e assegnazioni', () => {
    expect(store.corsi().length).toBe(3);
    expect(store.corsiAttivi().map(c => c.id)).toEqual([1, 2]);
    expect(store.categorie()).toEqual(['Informatica', 'Normativa', 'Sicurezza']);
    expect(store.assegnazioniPerCorso().get(1)).toBe(2);
    expect(store.assegnazioniPerCorso().get(3)).toBeUndefined();
    expect(fixture.nativeElement.textContent).toContain('Area referente academy');
  });

  it('aggiorna corso e assegnazioni collegate dopo la disattivazione', () => {
    store.disattivaCorso(1).subscribe();
    http.expectOne({ method: 'PUT', url: '/api/corsi/1/disattiva' }).flush({ ...CORSI[0], attivo: false });
    expect(store.corsi().find(c => c.id === 1)?.attivo).toBe(false);
    expect(store.assegnazioni().filter(a => a.corsoId === 1).every(a => !a.corsoAttivo)).toBe(true);
  });

  it('riattiva un corso inviando tutti i suoi dati', () => {
    store.riattivaCorso(CORSI[2]).subscribe();
    const req = http.expectOne({ method: 'PUT', url: '/api/corsi/3' });
    expect(req.request.body).toEqual({
      titolo: 'Privacy', descrizione: undefined, categoria: 'Normativa', durataOre: 2, obbligatorio: true, attivo: true,
    });
    req.flush({ ...CORSI[2], attivo: true });
    expect(store.corsiAttivi().length).toBe(3);
  });

  it('annulla un\'assegnazione', () => {
    store.annullaAssegnazione(100).subscribe();
    const req = http.expectOne({ method: 'PUT', url: '/api/assegnazioni/100/annulla' });
    req.flush({ ...ASSEGNAZIONI[0], stato: 'Annullato', dataCompletamento: null });
    // resta nell'elenco (storico) con il nuovo stato
    expect(store.assegnazioni().map(a => a.id)).toEqual([100, 101, 102]);
    expect(store.assegnazioni()[0].stato).toBe('Annullato');
  });
});

describe('AdminComponent - schede nell\'URL', () => {
  it('apre la scheda indicata da ?sezione e cambia l\'URL quando si sceglie un\'altra scheda', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(),
        provideRouter([{ path: 'admin', component: AdminComponent }]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    const admin = await harness.navigateByUrl('/admin?sezione=dipendenti', AdminComponent);
    flushDatiIniziali(TestBed.inject(HttpTestingController));
    harness.detectChanges();

    expect(admin.sezione()).toBe('dipendenti');
    expect(harness.routeNativeElement?.querySelector('app-dipendenti')).toBeTruthy();

    admin.apri('statistiche');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/admin?sezione=statistiche');
    expect(admin.sezione()).toBe('statistiche');
    TestBed.inject(HttpTestingController).match(() => true);
  });
});
