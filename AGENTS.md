# Taskly â€” Memoria progetto (OpenCode)

## Struttura repo
- `/src` â€” app web Next.js (root, porta 3000 in dev).
- `/desktop` â€” app Electron: **carica direttamente il progetto web** (frontend = `/src`,
  Next su `:3000`, stesso dev server della root via `npm run dev` in desktop).
  Backend Express locale **minimo** su `:5000`, solo per il flusso login Google
  (`desktop/server/routes/auth.ts` + middleware/supabase lib; niente realtime).
  Electron main/preload: `desktop/main.ts`, `desktop/preload.ts` (compilati in
  `main.js`/`preload.js` via `npm run build:electron`, `tsconfig.electron.json`).
- `/mobile`, `/supabase` â€” altri target, stesso database Supabase del web.
- `.env*` ovunque sono **gitignored**: mai committare segreti, mai stamparli nei log.

## Landing â€” regole contenuto (non regredire)
- ZERO dati d'uso inventati (nÃ© "5h risparmiate", nÃ© numeri utenti, nÃ© loghi finti):
  i contenuti devono essere descrittivi/qualitativi o tracciabili pubblicamente.
- `land.cmpHeaderTaskly` Ã¨ una chiave di BRANDING ("Taskly", usata da
  Navbar/Footer/Sidebar): NON Ã¨
  una chiave della tabella di confronto, non eliminare mai.
- Sezione `#comparison` (`src/components/Comparison.tsx`, chiavi i18n
  `land.cx*`): tre card Notion/ClickUp/Trello (punto di forza dichiarato +
  dolori concreti documentati pubblicamente + risposta Taskly con SOLO
  funzioni reali) + matrice qualitativa 5 righe con legenda â—â—â—‹ e nota di
  onestÃ . L'utente la considera un punto cardine: niente superficialitÃ .
- Struttura (2026-12-10): 6 sezioni = Hero, `#demo` (DashboardShowcase),
  `#features` (HowItWorks), `#comparison`, `#pricing`, `#faq` + CtaBanner.
  Rimosse ValueProposition/GettingStarted/ProblemSolution/SocialProof/
  UseCases/AppsSection (ripetitive; le app stanno su `/download`).
- Anteprima link: `src/app/opengraph-image.tsx` (next/og, statica al build,
  vale anche per X). Solo font Geist di default: niente glifi esotici (✓
  ecc.) o il build tenta un download font e fallisce.

## Decisioni prese (non regredire)
1. **Template/progetti come Pagina Vuota**: template e progetti nascono come pagine
   libere modificabili (`type: "empty"`, blocchi), non come viste strutturate.
   - Convertitore: `src/lib/templateToBlocks.ts` (`toEditableBlocks`,
     `toEditablePageTemplate`, `toEditableQuickTemplate`). Idempotente, rigenera gli id.
   - Toggle "Pagina libera modificabile" (default ON) in `AddPageModal.tsx` e
     `TemplateGalleryModal.tsx`; OFF = vista strutturata originale.
   - `addPage` in `src/app/dashboard/page.tsx` conserva il `label` passato anche per
     le pagine `empty`; l'onboarding converte sempre in pagina modificabile; i dati
     template vanno clonati in profonditÃ  prima del `setPages`.
2. **Desktop: login Google via browser web esterno** (il webview Electron Ã¨ bloccato
   da Google con 403 disallowed_useragent). Flusso OAuth code + redirect loopback:
   - Backend `desktop/server/routes/auth.ts`: `GET /google/start` (JSON `{url,state}` o
     redirect), `GET /google/callback` (scambia il code, pagina HTML di conferma senza
     token), `GET /google/result?state=` (polling renderer, one-shot, TTL 10 min).
     Vecchio `POST /google` (GIS) tenuto per compatibilitÃ .
   - Renderer `src/components/GoogleWebLoginButton.tsx` usato da Login/Register;
     apre il browser via `electronAPI.openExternal` (fallback `window.open` in dev).
   - IPC `auth:open-external` in `main.ts`/`preload.ts` (solo URL `https://`).
   - Env server: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
     `GOOGLE_DESKTOP_REDIRECT_URI=http://127.0.0.1:5000/api/auth/google/callback`
     (da registrare nei redirect URI del client OAuth, o client tipo "Desktop app").
   - Dopo modifiche a `main.ts`/`preload.ts`, ricompilare (`npm run build:electron`).
3. **Il fork desktop/src Ã¨ stato eliminato**: l'app desktop esegue direttamente il
   progetto web. Profitto:
   - Realtime socket.io rimosso ovunque (backend loopback same-machine-only,
     frontend giÃ  polling-only): nessun file socket nÃ© evento socket client/server.
   - `desktop/server` ridotto a index.ts + routes/auth + lib/supabase + 4 middleware;
     tutte le altre route Express (tasks/workspaces/billing/â€¦) sono orfane e rimosse
     (le API Next del web le sostituiscono; il `meta` pagine Ã¨ persistito da
     `src/lib/server/db.ts` `PAGE_META_KEYS`).
   - Lo script `desktop npm run server` deve restare `ts-node -T -P tsconfig.electron.json`
     (`-P` = project, NON `--tsconfig`); senza `-P`, dopo la rimozione di
     `desktop/tsconfig.json`, ts-node risale all' tsconfig root (bundler/esnext) e
     l'avvio muore con TS5011 (rootDir).
   - Dep desktop potate a: express/cors/dotenv/express-rate-limit/jsonwebtoken/
     google-auth-library/@supabase/supabase-js â€” niente piÃ¹ next/react nel
     desktop dopo il passaggio a standalone (il web c'Ã¨ giÃ  nel bundle).
4. **Packaging prod (`npm run package`)**: il frontend Ã¨ il build Next
   `output: "standalone"` della root (`next.config.mjs`), avviato come child
   process in prod:
   - `next.config.mjs`: `output: "standalone"` produce `.next/standalone`
     (server.js + node_modules minimi, self-contained).
   - `desktop/package.json` `build.extraResources`: copia
     `../.next/standalone` â†’ `resources/web` (con `filter: ["**/*", "!.env*"]`,
     niente segreti nel pacchetto), `../.next/static` â†’ `web/.next/static`,
     `../public` â†’ `web/public`.
   - `desktop/main.ts` prod: `loadRuntimeEnv()` (env runtime da
     `%APPDATA%/Taskly/.env` o `resources/web/.env`), poi spawn
     `node resources/web/server.js` (via `process.execPath`+
     `ELECTRON_RUN_AS_NODE`, `PORT=3000 HOSTNAME=127.0.0.1`), poi
     `waitForHttp` prima di creare la finestra (niente setTimeout arbitrari).
   - Ordine `npm run package`: build:electron â†’ root `npm run build` (serve il
     build standalone, richiesto) â†’ electron-builder. Non lanciare
     electron-builder senza il build root aggiornato.
   - Runtime non testabile qui: provato `electron-builder --dir` (win-unpacked
     ok, resources/web completo e senza .env) e `node server.js` dalla
     directory pacchettizzata (/dashboard 200). Manca solo il test completo
     Taskly.exe (finestra + login Google + badge) da parte dell'utente.
   - Distribuzione scelta: **"pubblica + backend remoto"** (variante "privata
     controllata" resta possibile):
     - `next.config.mjs`: rewrite `beforeFiles` `/api/*` â†’
       `DESKTOP_REMOTE_API_URL` (build-time; assente = self-contained).
       ATTENZIONE il default `afterFiles` NON basta: le route /api locali
       farebbero ombra al rewrite.
     - Nuovi endpoint remoti: `src/app/api/auth/desktop/start` (costruisce
       l'URL Google con redirect loopback) e `.../exchange` (scambia il code
       con GOOGLE_CLIENT_SECRET â†’ signInWithIdToken â†’ buildSessionResponse).
     - `desktop/server/routes/auth.ts`: `IS_REMOTE` da `DESKTOP_REMOTE_API_URL`
       env > `appconfig.json` (NB: path `../../appconfig.json` da
       server/routes); in remoto lo scambio delega tutto al deployment,
       in locale resta il flusso con le chiavi.
     - `desktop/appconfig.json`: `remoteApi` (default l'URL Vercel; `""` =
       self-contained privato).
     - `desktop/package.cjs`: `npm run package` legge l'appconfig e imposta
       la env del build root.
     - Stato RAGGIUNTO (2026-10-25): deployment riattivato + commit/push.
       Il build Vercel falliva con `output: "standalone"` (ENOENT
       next-server.js.nft.json) â†’ fix: standalone solo fuori da Vercel
       (`VERCEL=1` â†’ output default; commit 117d3ac). Verifica post-push
       REMOTA passata: health 200, start 200 con url Google, negative 400,
       exchange FAKE â†’ 401 (segni Google env ok su Vercel). Push 16 env
       fatto. Installer pubblico ricostruito: `dist/Taskly-Setup-0.1.0.exe`
       (appconfig nello asar, 0 file .env, server pacchettizzato /dashboard
       200). Manca SOLO il test completo Taskly.exe (login Google + badge)
       da parte dell'utente.
     - Istruzioni per i tester: `desktop/DISTRIBUZIONE.md`.
     - Un'app desktop con l'URL remoto funziona per qualsiasi utente senza
       .env; serve il push delle rotte desktop + la riattivazione Vercel.
     - Push env su Vercel ESEGUITO (2026-10-25): 16 variabili dal `.env` root
       (solo le 2 vuote RESEND_API_KEY/SUPPORT_EMAIL saltate) su
       production+preview+development del progetto `vertex-782b/taskly`.
       Ostacoli incontrati: (1) npx.ps1 si rompe se si passa il valore via
       stdin â†’ usare `node <percorso>/vercel/dist/index.js` diretto; (2) la
       CLI â‰¥65 vuole `--environment ...` ripetuto, NON i positional
       `production preview development`. Token CLI usato poi rimosso dal
       disco: COMUNQUE RUOTARE il token (era transitato in chat).


5.  **Verifica JWT ES256 via JWKS Supabase** (2026-10-26, commit ac1aa5d):
    il progetto Supabase usa le JWT signing keys asimmetriche, i token di
    sessione sono `ES256` (kid `4346b7ef-...`) e NON piu HS256 col legacy
    secret. Verificare ES256 con HS256 dava "invalid algorithm" -> 401 su
    ogni route autenticata -> banner rosso "Salvataggio non riuscito" a
    ogni flush pagine (delete inclusi).
    - `src/lib/server/auth.ts`: branch sull'`alg` dell'header - HS256 ->
      `SUPABASE_JWT_SECRET` legacy; ES256/RS256 -> `jwt.verify` con la
      chiave pubblica del JWKS (`SUPABASE_URL/.well-known/jwks.json`).
      Tutto SINCRONO (`createPublicKey` JWK->chiave): 60+ route chiamano
      `getAuthUser(request)` come VALORE; renderla async rompe il check
      `!user` (Promise truthy, `user.id` undefined, 500 uuid error).
    - Cache chiavi su `globalThis.__tasklySupabaseJwksCache` (TTL 1h,
      ricaric on kid-miss per rotation): instrumentation e bundle route
      sono istanze modulo SEPARATE, il module-level cache non basta.
    - `src/instrumentation.ts`: `register()` scald la cache PRIMA che il
      server accetti richieste -> nessun 401 a cold start.
6.  **Note: drag&drop con indent "di fianco"** (commit 34461fa): zona destra
    della riga durante il drag (passi da 20px, max 5 livelli) = drop "child"
    (il blocco atterra indentato sotto la riga); indicatore verticale grigio
    semitrasparente durante l'hover e guida verticale grigia persistente per
    le righe indentate (`block.indent` persistito nei dati pagina).
    Indicatore orizzontale prima/dopo (dropLine) grigio semitrasparente
    (`bg-gray-400/60`), non piu accent viola.
7.  **Audit 2026-12** (`docs/audit/index.html`): report completo
    (funziona / non va / manca / marketing). Corretti: 404 API catch-all
    vuoto dalla 2a richiesta, warmup JWKS che non attendeva + 401 a TTL
    scaduto (ora stale-while-revalidate), limiter Upstash mai attivo,
    claim landing falsi ("tempo reale", "demo gratuita", "recensioni",
    video demo segnaposto, Starter "3 pagine"), sitemap con pagine private.
    Rimosso codice morto: `components/landing/*`, `app/(marketing)`,
    `content/landing.ts`, ProductDemo, CoachTour, NotificationBell e altri.
    Chiusi il 2026-12-10: listino solo funzioni reali (Pro = AI illimitata
    + 5 persone, Business = 10, Enterprise su misura); `maxMembers` applicato
    in POST /workspaces/[id]/members (piano del PROPRIETARIO, 403
    plan_member_limit); `getPlan` ignora piani con status Stripe diverso da
    active/trialing/past_due; /api/ai/chat solo loggati (401
    AI_LOGIN_REQUIRED); analytics solo pageview/error max 10 e rimosso
    /stats/recent; support via RESEND_FROM/SUPPORT_EMAIL (503 se mancano,
    l'SDK Resend RESTITUISCE l'errore, non lo lancia); privacy con Stripe,
    Resend, xKiro, Slack/Zoom. APERTO: impostare RESEND_API_KEY e
    SUPPORT_EMAIL su Vercel (utente).
    Chiusi il 2026-12-10 (2): ESLint a zero (vedi Bug risolti), landing a
    6 sezioni + OG image, funnel d'uso in `supabase/funnel.sql` (sola
    lettura: registrati -> pagina creata (>=2 pagine, l'onboarding ne crea
    1) -> ritorno 1g/7g via `pages.updated_at`; visite da `analytics`).
    Niente nuovi eventi/dipendenze per misurare. APERTO: video demo (da
    registrare a mano dall'utente), dominio.
## Convenzioni di lavoro
- **Salvare sempre su GitHub**: a fine lavoro e a ogni checkpoint, committare e fare
  push su GitHub senza aspettare richiesta dell'utente. Regola da ricordare in
  ogni sessione prima di chiudere.
- Risposte in italiano, brevi e concise; riferimenti al codice come `path:riga`.
- Verifica sempre con `tsc --noEmit` ed `eslint` sui file toccati prima di chiudere.
- Preferisci `edit` su file esistenti; nuovi file solo se necessario.
- Mai indovinare URL o ID modello; mai committare `.env`.
- File di test temporanei (`scripts/tmp-*`, `e2e-tmp/`, probe Playwright,
  script una-tantum in TEMP): solo se servono, eseguirli e ELIMINARLI subito
  dopo il pass. Mai committarli nÃ© lasciarli nel repo.

## Bug risolti (non reintrodurre)
- `Sidebar.tsx`: mai usare una variabile prima della sua dichiarazione `const`
  (TDZ ReferenceError scattava solo con â‰¥1 pagina, cioÃ¨ a ogni creazione pagina).
  Verificato con Playwright reale su tutti i template prima di chiudere.
- Mobile web (verifica a 390px con Playwright): sidebar chiusa di default sotto
  768px + auto-chiusura dopo navigazione; toolbar ItemList scrollabili;
  blocchi NotesView con textarea auto-growing (niente piÃ¹ testo tagliato).
- Header pagina (PageHeader: icona + titolo modificabili) presente in tutte le
  viste: notes/empty, tasks, goals, calendar, braindump.
- Architettura pagine: ogni pagina Ã¨ testo libero + componenti incorporati
  (tasks-embed ItemList, goals-embed GoalsView, planner-embed CalendarView),
  con riga scrivibile finale. Mai appiattire i dati in checkbox: i dati vivono
  nel blocco (items/goals/schedule). Vale per template, progetti, onboarding e
  tipi base (tranne braindump/empty strutturati).
- Pagine ospite in `taskly_pages_v1` (seed solo senza token); analitiche senza
  skeleton (render immediato); MAI hook dopo early return (giÃ  causato warning
  Hooks order: gate `loading` sempre dopo tutti gli hook).
- Card blocchi con overflow-visible (menu +/slash non tagliati); pagine a tutta
  larghezza (niente max-w nelle viste).
- Titolo pagina: click diretto sul testo (niente bottone matita); picker icona
  con viste separate Emoji | Icone.
- Niente impostazioni rapide nei menu dashboard (tema/lingua solo in /settings).
- Picker icone: tutte le 1500+ subito (niente paginazione), colore icone
  (7 colori, applicato subito o alla scelta), ~250 emoji in 8 sezioni
  (fromCodePoint, mai surrogate a mano).
- React Compiler + ESLint (`react-hooks/set-state-in-effect`, ref in render):
  niente `setState` sincrono negli effect; valori derivati in render o
  pattern "prev key" (`if (key !== prevKey) { setPrevKey(key); ... }`),
  localStorage con init lazy o `useSyncExternalStore` (useOnboarding).
  Il compilatore segnala solo il PRIMO errore per componente: dopo un fix
  rilanciare eslint. Verificare la Sidebar con Playwright a ogni modifica.
- 429 AI = limiter globale /api (non crediti reali): messaggio "Crediti AI
  esauriti" con Retry-After; NotificationBell rimosso (non era montato, audit 2026-12);
  budget 600 req/15min per IP.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


