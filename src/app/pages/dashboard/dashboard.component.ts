import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CorsiService, CorsoAssegnato, giorniA, StatoAssegnazione, STATI } from '../../services/corsi.service';
import { AcademyAdminService, Assegnazione, Corso, messaggioErrore } from '../../services/academy-admin.service';
import { IfAdminDirective } from '../../utils/if-admin.directive';

// quanti elementi mostrare negli elenchi brevi della dashboard
const MAX_ELENCO = 5;
// entro quanti giorni una scadenza è "vicina"
const GIORNI_IN_SCADENZA = 7;

/**
 * Pagina di arrivo dopo il login: riepilogo dei propri corsi per tutti,
 * più il riepilogo dell'academy per il referente (Admin).
 */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, IfAdminDirective],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private authSrv = inject(AuthService);
  private corsiSrv = inject(CorsiService);
  private adminSrv = inject(AcademyAdminService);

  protected readonly user = this.authSrv.currentUser;
  protected readonly stati = STATI;
  protected readonly giorniInScadenza = GIORNI_IN_SCADENZA;

  // --- i miei corsi (tutti i ruoli) ---
  mieiCorsi = signal<CorsoAssegnato[]>([]);
  mieiLoading = signal(true);
  mieiErrore = signal<string | null>(null);

  mioRiepilogo = computed(() => {
    const corsi = this.mieiCorsi();
    const completati = corsi.filter(c => c.stato === 'Completato').length;
    return {
      totale: corsi.length,
      completati,
      daCompletare: corsi.length - completati,
      scaduti: corsi.filter(c => c.stato === 'Scaduto').length,
      inScadenza: corsi.filter(c => this.inScadenza(c)).length,
      obbligatoriDaCompletare: corsi.filter(c => c.obbligatorio && c.stato !== 'Completato').length,
      percentuale: corsi.length ? Math.round(completati / corsi.length * 100) : 0,
    };
  });

  /** Corsi non completati, dal più urgente: prima gli scaduti, poi per scadenza, poi senza scadenza. */
  prossimiCorsi = computed(() =>
    this.mieiCorsi()
      .filter(c => c.stato !== 'Completato')
      .sort((a, b) => confrontaScadenze(a.dataScadenza, b.dataScadenza) || a.titolo.localeCompare(b.titolo, 'it'))
      .slice(0, MAX_ELENCO));

  // --- riepilogo academy (solo Admin) ---
  catalogo = signal<Corso[]>([]);
  assegnazioni = signal<Assegnazione[]>([]);
  adminLoading = signal(false);
  adminErrore = signal<string | null>(null);

  adminRiepilogo = computed(() => {
    const perStato: Record<StatoAssegnazione, number> = { Assegnato: 0, InCorso: 0, Completato: 0, Scaduto: 0, Annullato: 0 };
    for (const a of this.assegnazioni()) {
      perStato[a.stato]++;
    }
    // le annullate restano nel conteggio per stato ma non contano per totali e percentuale
    const assegnazioni = this.assegnazioni().filter(a => a.stato !== 'Annullato');
    const attivi = this.catalogo().filter(c => c.attivo).length;
    return {
      corsiAttivi: attivi,
      corsiDisattivati: this.catalogo().length - attivi,
      assegnazioni: assegnazioni.length,
      perStato,
      inScadenza: assegnazioni.filter(a => this.inScadenza(a)).length,
      percentuale: assegnazioni.length ? Math.round(perStato.Completato / assegnazioni.length * 100) : 0,
    };
  });

  /** Assegnazioni scadute, dalla più vecchia: sono quelle da sollecitare. */
  assegnazioniScadute = computed(() =>
    this.assegnazioni()
      .filter(a => a.stato === 'Scaduto')
      .sort((a, b) => confrontaScadenze(a.dataScadenza, b.dataScadenza))
      .slice(0, MAX_ELENCO));

  ngOnInit() {
    this.caricaMieiCorsi();
    if (this.authSrv.isAdmin()) {
      this.caricaAcademy();
    }
  }

  caricaMieiCorsi() {
    this.mieiLoading.set(true);
    this.mieiErrore.set(null);
    this.corsiSrv.getAssegnati().subscribe({
      next: corsi => {
        this.mieiCorsi.set(corsi);
        this.mieiLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.mieiLoading.set(false);
        this.mieiErrore.set(messaggioErrore(err, 'Non è stato possibile caricare i tuoi corsi.'));
      }
    });
  }

  caricaAcademy() {
    this.adminLoading.set(true);
    this.adminErrore.set(null);
    forkJoin({
      corsi: this.adminSrv.getCorsi(),
      assegnazioni: this.adminSrv.getAssegnazioni(),
    }).subscribe({
      next: ({ corsi, assegnazioni }) => {
        this.catalogo.set(corsi);
        this.assegnazioni.set(assegnazioni);
        this.adminLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.adminLoading.set(false);
        this.adminErrore.set(messaggioErrore(err, 'Non è stato possibile caricare il riepilogo dell\'academy.'));
      }
    });
  }

  // --- helper per il template ---

  /** Frase sotto il saluto: per il referente conta prima ciò che è da sollecitare. */
  sintesi(): string {
    if (this.mieiLoading() || this.adminLoading()) return 'Stiamo caricando i dati…';

    const daSollecitare = this.adminRiepilogo().perStato.Scaduto;
    if (daSollecitare > 0) {
      return daSollecitare === 1 ? 'C\'è 1 assegnazione scaduta da sollecitare.' : `Ci sono ${daSollecitare} assegnazioni scadute da sollecitare.`;
    }
    const { scaduti, daCompletare, totale } = this.mioRiepilogo();
    if (scaduti > 0) return `Hai ${scaduti} ${scaduti === 1 ? 'corso scaduto' : 'corsi scaduti'} da completare.`;
    if (daCompletare > 0) return `Hai ${daCompletare} ${daCompletare === 1 ? 'corso' : 'corsi'} da completare.`;
    if (totale > 0) return 'Hai completato tutti i corsi assegnati. Ottimo lavoro!';
    return 'Nessuna scadenza da seguire.';
  }

  /** Giorni di ritardo di un'assegnazione scaduta. */
  ritardo(dataScadenza: string | null): string {
    if (!dataScadenza) return '—';
    const giorni = -giorniA(dataScadenza);
    return `${giorni} ${giorni === 1 ? 'giorno' : 'giorni'}`;
  }

  saluto() {
    const ora = new Date().getHours();
    return ora < 13 ? 'Buongiorno' : ora < 18 ? 'Buon pomeriggio' : 'Buonasera';
  }

  etichettaStato(stato: StatoAssegnazione) {
    return STATI.find(s => s.value === stato)?.label ?? stato;
  }

  classeStato(stato: StatoAssegnazione) {
    switch (stato) {
      case 'Completato': return 'text-bg-success';
      case 'Scaduto': return 'text-bg-danger';
      case 'InCorso': return 'text-bg-info';
      case 'Annullato': return 'text-bg-light border text-decoration-line-through';
      default: return 'text-bg-secondary';
    }
  }

  /** Testo breve sulla scadenza di un elemento non completato. */
  tempoRimasto(dataScadenza: string | null): string {
    if (!dataScadenza) return 'nessuna scadenza';
    const giorni = giorniA(dataScadenza);
    if (giorni < 0) return `scaduto da ${-giorni} ${-giorni === 1 ? 'giorno' : 'giorni'}`;
    if (giorni === 0) return 'scade oggi';
    if (giorni === 1) return 'scade domani';
    return `scade tra ${giorni} giorni`;
  }

  private inScadenza(c: { stato: StatoAssegnazione, dataScadenza: string | null }) {
    return (c.stato === 'Assegnato' || c.stato === 'InCorso')
      && !!c.dataScadenza && giorniA(c.dataScadenza) <= GIORNI_IN_SCADENZA;
  }
}

// le date YYYY-MM-DD si confrontano come testo; senza scadenza va in fondo
const confrontaScadenze = (a: string | null, b: string | null) =>
  a === b ? 0 : a === null ? 1 : b === null ? -1 : a.localeCompare(b);
