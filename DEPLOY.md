# Deploy gratuito: Render + Azure SQL

| Parte | Dove | Piano |
|---|---|---|
| Frontend Angular (questo progetto) | Render, *Static Site* `academy-web` | gratis |
| API Express (`its_2527_api_server-main`) | Render, *Web Service* `academy-api` | gratis |
| Database SQL Server | Azure SQL Database, offerta gratuita | gratis (si mette in pausa a credito esaurito) |

Il sito statico inoltra le chiamate `/api/*` all'API (regola di *rewrite* in `render.yaml`):
il codice Angular resta con i percorsi relativi `/api/...` e non serve configurare CORS.

Limiti da sapere:

- il Web Service gratuito di Render si spegne dopo ~15 minuti senza visite: la prima richiesta dopo la pausa impiega circa un minuto;
- anche il database serverless si mette in pausa quando non è usato: la prima query può impiegare qualche secondo.

---

## 1. Database su Azure (dal tuo PC)

Prerequisiti, una volta sola:

```powershell
winget install Microsoft.AzureCLI
```

Riapri il terminale, poi:

```powershell
az login
```

Dalla cartella del backend:

```powershell
cd ..\its_2527_api_server-main
.\scripts\azure-sql.ps1
```

Lo script crea gruppo di risorse, server SQL e database **in modalità gratuita**, apre il firewall al tuo IP,
esegue `npm run seed` (schema + utenti e corsi di prova) e salva le credenziali in `.env.azure` (escluso da git).
Annota i valori `DB_SERVER`, `DB_USER`, `DB_PASSWORD` che stampa alla fine.

Opzioni utili: `-Location <regione>` (di default `swedencentral`: con Azure for Students, tra le regioni ammesse, è quella che accetta nuovi server SQL; lo script lo verifica prima di creare qualcosa), `-ResourceGroup nome`, `-SkipSeed`.

## 2. Codice su GitHub

Render pubblica da un repository GitHub: crea **due repository** (es. `academy-web` e `academy-api`) e carica i progetti.

```powershell
git init
git add .
git commit -m "Primo commit"
git branch -M main
git remote add origin https://github.com/<utente>/<repository>.git
git push -u origin main
```

Esegui questi comandi in ciascuna delle due cartelle, ognuna col proprio URL.
Controlla prima con `git status` che non compaiano `.env`, `.env.azure` o `test-users.local.ts`: sono nei `.gitignore`.

## 3. API su Render

1. Render → **New → Blueprint** → scegli il repository dell'API (contiene `render.yaml`).
2. Render chiede i valori di `DB_SERVER`, `DB_USER`, `DB_PASSWORD`: incolla quelli del punto 1.
   `JWT_SECRET` lo genera Render.
3. Apri il servizio `academy-api` → **Connect → Outbound** e copia gli indirizzi IP in uscita.
4. Aprili nel firewall di Azure, uno per riga (sostituisci server e intervallo):

   ```powershell
   az sql server firewall-rule create --resource-group academy-rg --server <nome-server> --name render-1 --start-ip-address 74.220.48.0 --end-ip-address 74.220.48.255
   ```

   Per una semplice demo puoi invece aprire il firewall a tutti (il database resta protetto dalla password):

   ```powershell
   az sql server firewall-rule create --resource-group academy-rg --server <nome-server> --name tutti --start-ip-address 0.0.0.0 --end-ip-address 255.255.255.255
   ```

5. Render → `academy-api` → **Manual Deploy → Restart service**, poi apri `https://<url-api>/api/docs`.

## 4. Frontend su Render

1. Se l'URL dell'API non è `https://academy-api.onrender.com` (Render aggiunge un suffisso se il nome è già preso),
   aggiorna la riga `destination` in `render.yaml` e fai push.
2. Render → **New → Blueprint** → scegli il repository del frontend.
3. Apri l'URL del sito `academy-web` e accedi con un utente di prova.

## Aggiornamenti successivi

Ogni `git push` sul ramo `main` ripubblica in automatico il servizio corrispondente.

## Rimuovere tutto

```powershell
az group delete --name academy-rg
```

Su Render: servizio → Settings → Delete.
