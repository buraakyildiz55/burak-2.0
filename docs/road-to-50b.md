# Road to 50B – V0.1.0-dev.1
Development branch; not a production release. The existing BURAK 2.0 IndexedDB is not opened or uploaded. Existing icons are retained provisionally. Firebase web config is a public client configuration; access control relies on the deployed UID-restricted Firestore rules. No passwords, Hypixel or SkyCrypt private keys belong in this repository.
Data layout: users/{uid}/{tasks|ledger|settings|positions}/{docId}. Separate records and merge writes reduce overwriting of unrelated records; edits to the same field use Firestore last-write-wins. The app displays pending/cache/server snapshot states. No live sync test has been performed. First login requires internet; offline persistence requires a supported browser and loaded SDK. Offline security and user acceptance must be tested. No automatic registration. Manual balances are separate from realized ledger profits; historical start capital is not treated as income. Import of strategy JSON is available; backup export only, restore not implemented. Profile and market API integration remains blocked pending approved server-side access and policy checks. No automated Minecraft actions.
Before production: run CI, test authenticated read/write and denied unauthenticated/other UID access, test concurrent changes across devices, offline and reconnect, verify cached session and update behavior; set allowed auth domains if needed; implement backup restore, test ledger correction/position workflows. Obtain user acceptance before merging. Existing planner regression workflows target old UI and need explicit migration before merge.
## dev.2
Added manually requested public Bazaar data, task archive, and validation of confirmed ledger amounts. Browser smoke tests use the real Firebase SDK in Chromium and WebKit without signing in. Live Firebase authentication/read/write and cross-device tests remain manual. Player data must be fetched only in compliance with provider policies, not continuously polled or tracked. No API credentials for player data have been provisioned. Browser CORS for Bazaar must be confirmed in preview.

Preview cache namespace is scoped to the app path; the existing BURAK 2.0 service worker cache is not deleted. Preview does not read or migrate the old personal IndexedDB.

## dev.4
Reimport is a full replacement of open tasks for the selected date, after confirmation and when the task snapshot is synchronized. Omitted open tasks and duplicate normalized titles in the same chat are archived, not deleted. Completed tasks remain stored. Existing task identifiers and completion status are retained where appropriate. Different wording cannot be reliably recognized as semantic duplication; Chat 00 receives current tasks and must avoid repeating completed work. Concurrent imports from two devices are not supported.

## 0.2.0-dev.1
Optional purpose/steps/finish/minutes in plan schema, backward-compatible with older plans. Task-specific chat 00 prompts no longer request a fresh JSON plan. Wait states with absolute timestamps and visible due status (no notifications or background operations). Omitted waiting tasks retained during replacement; verify existing duplicates manually. Per-task result notes included in later copied prompts (12 latest, up to 2000 characters each), no automatic chat access. Read-only guide with schematic workflow and fictional examples. UI integration and actual writes need real-account testing. No new service or paid dependency.

## 0.2.0-dev.2
Expanded read-only guide with explicit cadence and open-position lifecycle, example day, and two linked genuine 2022 community screenshots (not verified as current UI; externally hosted, no-referrer, may fail to load). Task-specific fallback checklists, optional persisted step checkmarks (separate from completion), and previous-day waiting tasks visible. Open positions and order partial fills still require manual bookkeeping; no automatic game operations or notifications. Existing data are not migrated or deleted. Test UI with mocked data; real cloud writes require user acceptance.

## 0.2.0-dev.3
Fix checklist progress display while a checkbox is focused. Update the count immediately, reconcile displayed checkmarks from task snapshots without replacing active form inputs, and test check/uncheck without reloading. Practical acceptance remains pending.

## 0.2.0-dev.4
User accepted checklist immediate progress and persistence, and guide provisionally on 2026-12-07. Added separate personal notes tab with individual settings/note_<uuid> records, edit, archive and restore, existing UID-scoped sync and JSON backup, no automatic inclusion in prompts or financial records. No schema migration or new collection required. Live cloud write acceptance pending. Next milestone V0.3 account and market data.

## 0.3.0-dev.1
Structured manually confirmed account fields, public Mayor/election read on request, and indicative Bazaar order-book models with explicit user-provided fees and freshness guard. No player polling, private key or new paid service. Official API policy: https://developer.hypixel.net/policies/ . Authenticated profile endpoint still requires approved secure integration. Browser tests mock public endpoints; real CORS/response and cloud acceptance pending. Not affiliated with Hypixel.

## 0.3.0-dev.2
User confirmed installation, real Bazaar and Mayor read, account form save. Bundled collapsible market panels, capital allocation with explicit reserve and over-allocation check, manual trade scenario calculator. No automatic financial entries. Hosted AI still requires approval; local open-source SIWC is a separate possible path, no secret keys or paid service added. Real-account acceptance pending.

## 0.4.0-dev.1
User confirmed installation and visibility of collapsible panels, calculator and capital plan. Added budget-limited Bazaar candidate screening (not time-to-fill predictions), quantity/cost tracking with transactional partial-sale ledger entries, income categories, session capture, monthly statistics. No historical market series, live AH execution data or integrated AI. Legacy positions remain manual. Tests use mock transactions; real cloud transaction and sync acceptance pending. No new collection or paid dependency.

## 0.5.0-dev.1
User confirmed 0.4 UI visibility; real sale and finance sync acceptance pending. Added explicitly rule-based local planning, preview and transactional append-only task insertion, preserving existing records. Chat prompts include remaining position cost and confirmed ledger total. AI remains external: hosted Sign in with ChatGPT requires supported integration/client registration and secure handling; no API billing or credentials introduced. See https://developers.openai.com/siwc/ and https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform . No autonomous market or game actions.

## 0.6.0-dev.1
User confirmed planner preview. Added persisted manual scenario comparison (Minions, Forge, Active), capital, estimated residual value, cycle costs, daily and active-hour modeled return, recovery periods; manual Forge production due dates and collection status; investment watchlist with thesis, exit and modeled return. No live market valuation, background alarms, automatic accounting or AI. Actual positions and ledger remain authoritative. Browser tests use isolated mock cloud; live acceptance pending. No new collection or paid dependency.

## 0.7.0-dev.1
Added manual setup scenarios with explicit requirements, equipment, capital, budget, estimated residual value, preparation opportunity cost and modeled incremental break-even. Added in-app due checks for waiting tasks and Forge, refreshed while open. Reset per-account UI planning state on auth change. No push notifications, live price checks, automatic game actions, new paid service or integrated AI. V0.6 automated checks and V0.7 cumulative checks required before publication; real acceptance pending.

CI retry: GitHub Actions run #47 failed before job creation (startup_failure); API retry rejected (403). Runtime source unchanged; trigger one fresh cumulative verification run. Publication remains blocked until complete checks pass.

## 0.9.0-dev.1 (bundled 0.8/0.9 candidate)
V0.7 exact parent 2a1262e: user-confirmed Windows Node core tests and installed Chrome smoke tests passed; WebKit installation incomplete; GitHub startup/queue failure. Added upcoming checks, atomic balance snapshots, separate manually confirmed networth, history, and local read-only backup structure validation plus cache/pending export labels. No automatic restore, push, secure AI or automatic account import. All new code requires cumulative browser testing; no production publish yet. Use a single development commit to avoid intermediate CI runs.

## 0.9.1-dev.1
V0.9.0 installed and UI accepted; cumulative CI #49 passed. Added single-page manual public AH BIN samples (not global lowest BIN or comparable sale prices), manual Bazaar observations with timestamps, and transactional standalone ledger reversal (linked position sales excluded; original date retained). Hosted AI requires approved access; Hypixel authenticated profile access requires a securely held application key; no new paid service. No backup restoration or background notifications. Test mock APIs and transaction; actual cloud acceptance pending.

## 1.0.0-rc.1
V0.9.1 installed per user; CI #50 passed. Expanded manual account fields, editable custom prompt preview, mobile accessibility, and conservative full backup recovery: new same-UID synced backups only, empty target, 1–200 records, 2 MB, validation and one transaction with all target IDs read before any writes. Existing IDs never overwritten, no deletes; other devices must be closed because transaction cannot detect unrelated new IDs. Old backups remain inspection-only. Actual deployed Firestore rules were not accessible in repository; live cross-device, offline, recovery and permissions remain unverified. External AI and authenticated player API not implemented. This is a release candidate, not full original scope V1.0. No new paid service. No live-account fake records.

## 1.0.0-rc.2
RC1 CI #51 passed and published. User reports finance, Bazaar, income, account, notes sync, chat, offline and general design pass; AH sample confusing, Dashboard label unclear, backup instructions needed; requested collapsible long sections. Added dashboard heading, grouped collapsible account/finance/trade/planning forms, in-app backup instructions, SkyCofl exact-tag active BIN endpoint with external full item/auction links. Source: https://sky.coflnet.com/wiki/api (one manual request, attribution, no paid endpoint). Provider freshness and real browser CORS not yet verified; mock tests only. No global comparable variant price or sale guarantees. Backup export practical check and cloud security still pending. No new paid service.
