import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { StatisticheComponent } from './statistiche.component';
import { AcademyAdminStore } from '../academy-admin.store';
import { flushDatiIniziali } from '../admin-test-data';
import { StatisticheAcademy } from '../../../services/academy-admin.service';

// risposta di GET /api/statistiche/academy
const STATISTICHE: StatisticheAcademy = {
  totale: { numeroAssegnazioni: 3, numeroCompletamenti: 2, percentualeCompletamento: 66.67, numeroScaduti: 1, numeroDipendenti: 2 },
  perMese: [
    { mese: '2026-11', numeroAssegnazioni: 0, numeroCompletamenti: 0, percentualeCompletamento: null },
    { mese: '2026-12', numeroAssegnazioni: 3, numeroCompletamenti: 2, percentualeCompletamento: 66.67 },
  ],
  perCategoria: [
    { categoria: 'Informatica', numeroAssegnazioni: 1, numeroCompletamenti: 0, percentualeCompletamento: 0 },
    { categoria: 'Sicurezza', numeroAssegnazioni: 2, numeroCompletamenti: 2, percentualeCompletamento: 100 },
  ],
  perMeseCategoria: [
    { mese: '2026-12', categoria: 'Informatica', numeroAssegnazioni: 1, numeroCompletamenti: 0, percentualeCompletamento: 0 },
    { mese: '2026-12', categoria: 'Sicurezza', numeroAssegnazioni: 2, numeroCompletamenti: 2, percentualeCompletamento: 100 },
  ],
};

describe('StatisticheComponent', () => {
  let http: HttpTestingController;

  async function crea() {
    TestBed.configureTestingModule({
      imports: [StatisticheComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), AcademyAdminStore],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AcademyAdminStore).load();
    flushDatiIniziali(http);

    const fixture = TestBed.createComponent(StatisticheComponent);
    await fixture.whenStable();
    return fixture;
  }

  const richiesta = () => http.expectOne(r => r.url === '/api/statistiche/academy');

  afterEach(() => http.verify());

  it('mostra totali e tabelle per ogni raggruppamento con i dati dell\'API', async () => {
    const fixture = await crea();
    const component = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;

    // senza filtri nessun parametro
    const req = richiesta();
    expect(req.request.params.keys()).toEqual([]);
    req.flush(STATISTICHE);
    fixture.detectChanges();

    // percentuale con due decimali (nell'app il separatore è la virgola: locale it-IT registrato in main.ts)
    expect(el.textContent).toMatch(/66[.,]67%/);
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.querySelector('tbody tr')?.classList).toContain('vuota');

    component.raggruppamento.set('categoria');
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('Informatica');

    component.raggruppamento.set('meseCategoria');
    fixture.detectChanges();
    expect(el.querySelectorAll('thead th').length).toBe(5);
    // il mese compare solo sulla prima riga del gruppo
    expect(el.querySelectorAll('tbody .mese').length).toBe(1);
  });

  it('richiede di nuovo le statistiche quando cambiano i filtri', async () => {
    const fixture = await crea();
    const component = fixture.componentInstance;
    richiesta().flush(STATISTICHE);

    component.modalita.set('mese');
    component.mese.set('2026-12');
    component.categoria.set('Sicurezza');
    component.dipendenteId.set(11);
    await fixture.whenStable();

    const req = richiesta();
    expect(req.request.params.get('da')).toBe('2026-12');
    expect(req.request.params.get('a')).toBe('2026-12');
    expect(req.request.params.get('categoria')).toBe('Sicurezza');
    expect(req.request.params.get('dipendenteId')).toBe('11');
    req.flush(STATISTICHE);
  });

  it('mostra l\'errore e continua a funzionare con i filtri successivi', async () => {
    const fixture = await crea();
    const component = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;

    richiesta().flush({ message: 'Errore del server' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(el.querySelector('.alert-danger')).toBeTruthy();

    component.categoria.set('Informatica');
    await fixture.whenStable();
    richiesta().flush(STATISTICHE);
    fixture.detectChanges();
    expect(el.querySelector('.alert-danger')).toBeNull();
    expect(component.statistiche()).toEqual(STATISTICHE);
  });
});
