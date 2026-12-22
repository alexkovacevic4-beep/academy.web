# Academy aziendale – frontend

Gestione dei percorsi formativi interni: il **referente Academy** pubblica i corsi e li assegna ai
dipendenti, il **dipendente** segue e completa i corsi che gli sono stati assegnati.

Questo è il frontend (Angular 21). Il backend (Express + SQL Server) è nel progetto
`its_2527_api_server-main`, che va avviato prima di questo.

## Tecnologie

- Angular 21: componenti standalone, signals, reactive forms, senza zone.js
- Bootstrap 5.3 e ng-bootstrap 20 (modali, ricerca con suggerimenti)
- Test con Vitest (`ng test`)
- Autenticazione JWT: il token è salvato nel browser e inviato a ogni chiamata come `Authorization: Bearer <token>`

## Requisiti

- Node.js 20.12 o successivo (sviluppato con Node 24) e npm
- SQL Server (in locale va bene SQL Server Express) per il backend

## Avvio

### 1. Backend

Nella cartella `its_2527_api_server-main` (dettagli nel suo README):

```bash
npm install
# copia .env.example in .env e imposta il server SQL e JWT_SECRET
npm run seed   # crea le tabelle e inserisce i dati di prova (si può rilanciare)
npm run dev    # API su http://localhost:3000
```

Con il backend avviato, la **documentazione delle API (Swagger)** è su
**http://localhost:3000/api/docs**.

### 2. Frontend

In questa cartella:

```bash
npm install
npm start      # http://localhost:4200
```

Le chiamate a `/api/**` vengono inoltrate al backend su `http://localhost:3000` (vedi `proxy.conf.json`),
quindi il backend deve essere avviato sulla porta 3000.

Il comando `ng` è installato solo nel progetto: usa `npm start` / `npm test` oppure `npx ng ...`
(o installa la CLI globalmente con `npm i -g @angular/cli`).

## Credenziali di test

Utenti creati da `npm run seed` nel backend (l'elenco completo è in `test-users.local.ts` del backend).
Sono dati inventati, validi solo nel database di sviluppo.

| Ruolo | Email | Password | Situazione |
|---|---|---|---|
| Referente Academy (Admin) | laura.conti@example.com | `Referente#2026` | accesso all'Area referente academy |
| Dipendente | marco.bianchi@example.com | `Dipendente#2026` | corsi in tutti gli stati: completati, in corso, in scadenza, scaduti |
| Dipendente | sara.esposito@example.com | `Dipendente#2026` | quasi tutto completato |
| Dipendente | luca.romano@example.com | `Dipendente#2026` | diversi corsi scaduti |
| Dipendente | chiara.ricci@example.com | `Dipendente#2026` | corsi appena assegnati, anche senza scadenza |
| Dipendente | davide.greco@example.com | `Dipendente#2026` | nessun corso assegnato |
| Dipendente | paolo.neri@example.com | `Dipendente#2026` | un solo corso, assegnato da poco |

Il seed crea anche 10 corsi in 4 categorie (2 disattivati, 2 senza assegnazioni e quindi eliminabili)
e assegnazioni degli ultimi mesi in tutti gli stati, con date calcolate rispetto al giorno in cui si lancia.

Un nuovo account creato dalla pagina **Registrati** ha il ruolo Dipendente e può accedere subito.

## Funzionalità

Tutte le pagine richiedono il login, tranne la **pagina iniziale**, **Accedi** e **Registrati**. Dopo il login si arriva alla
**Dashboard**; con il logout si torna alla pagina di accesso. Se la sessione scade si viene riportati
al login e, dopo l'accesso, alla pagina in cui ci si trovava.

### Dipendente

- **Dashboard**: riepilogo della propria formazione (da completare, in scadenza, scaduti,
  completati e percentuale) e i prossimi corsi da completare.
- **I miei corsi**: elenco dei corsi assegnati, divisi in *Da completare*, *Scaduti*, *Completati*, *Tutti*;
  filtri per categoria e scadenza; dettaglio del corso con data di assegnazione, scadenza e completamento;
  pulsante per segnare il corso come completato.

### Referente Academy (ruolo Admin)

Oltre a quanto sopra, nella **Dashboard** l'andamento dell'academy e la voce **Area referente academy**, con quattro sezioni:

- **Catalogo corsi**: elenco con descrizione, ricerca (titolo e descrizione) e filtri;
  creazione di un corso (con l'assegnazione facoltativa a dipendenti scelti subito); modifica; disattivazione e riattivazione;
  eliminazione, consentita solo per i corsi senza assegnazioni.
- **Assegnazioni**: elenco con filtri per dipendente, corso, categoria e stato;
  nuova assegnazione di un corso a un dipendente; modifica di scadenza e stato;
  annullamento (l'assegnazione resta nello storico con stato *Annullato* e il dipendente non la vede più).
- **Dipendenti**: elenco con ricerca per nome, cognome o email, filtro per ruolo e per chi ha corsi scaduti;
  per ognuno corsi assegnati, completati, da completare, scaduti e percentuale di completamento,
  con i collegamenti alle sue assegnazioni, alle sue statistiche e a una nuova assegnazione.
- **Riepilogo e statistiche**: corsi assegnati, completati e percentuale di completamento
  per mese, per categoria e per mese e categoria; filtri per mese o intervallo di mesi, categoria e dipendente.
  I dati sono calcolati dal backend (`GET /api/statistiche/academy`).

Nei campi per scegliere un dipendente si può scrivere nome, cognome o email per filtrare l'elenco.

Dopo ogni operazione riuscita (creazione, modifica, disattivazione, assegnazione, annullamento,
completamento) compare un messaggio di conferma in basso a destra; gli errori sono mostrati
nel modulo o sopra l'elenco interessato.

### Stati di un'assegnazione

| Stato | Significato |
|---|---|
| Da iniziare (`Assegnato`) | assegnato, non ancora iniziato |
| In corso (`InCorso`) | iniziato |
| Completato | completato, con la data di completamento |
| Scaduto | calcolato: la scadenza è passata senza completamento |
| Annullato | revocato dal referente; visibile solo al referente |

## Struttura

```
src/app/
├── app.config.ts            # provider globali: router, HttpClient + interceptor, caricamento utente all'avvio
├── app.routes.ts            # rotte; tutte protette da authGuard tranne home, login e register
├── components/
│   ├── navbar/              # menu laterale (le voci dipendono dal ruolo), barra in alto per gli ospiti
│   ├── notifiche/           # messaggi di conferma dopo le operazioni riuscite
│   └── user-menu/           # nome, email e logout
├── pages/
│   ├── home/                # pagina iniziale pubblica (chi ha già fatto l'accesso va alla dashboard)
│   ├── login/  register/    # accesso e registrazione
│   ├── dashboard/           # pagina iniziale dopo il login
│   ├── corsi/               # I miei corsi (dipendente)
│   ├── admin/               # Area referente academy
│   │   ├── academy-admin.store.ts   # dati condivisi dalle sezioni (corsi, dipendenti, assegnazioni)
│   │   ├── catalogo-corsi/  assegnazioni/  dipendenti/  statistiche/
│   │   ├── dipendente-picker/       # campo di ricerca del dipendente
│   │   └── conferma-dialog/         # finestra di conferma per le azioni distruttive
├── services/
│   ├── auth.service.ts          # login, registrazione, logout, utente corrente
│   ├── corsi.service.ts         # API dei corsi del dipendente
│   ├── academy-admin.service.ts # API del referente (catalogo, assegnazioni, utenti, statistiche)
│   ├── notifiche.service.ts     # messaggi di conferma (es. "Corso creato")
│   └── token-storage.service.ts # token in localStorage
└── utils/
    ├── auth.guard.ts  guest.guard.ts  admin.guard.ts   # accesso alle rotte
    ├── auth.interceptor.ts          # aggiunge il token; con 401 riporta al login
    ├── if-authenticated.directive.ts  # *ifAuthenticated
    └── if-admin.directive.ts          # *appIfAdmin: mostra un blocco solo al referente
```

Le autorizzazioni vere sono controllate dal backend: guard e direttive nel frontend servono solo
a non mostrare pagine e comandi che l'utente non può usare.

## Comandi

```bash
npm start        # server di sviluppo su http://localhost:4200
npm run build    # build di produzione in dist/
npm test         # test (Vitest), in modalità watch
npx ng test --watch=false   # test una sola volta
```
