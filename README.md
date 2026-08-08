# Runway 21 — Offline-First Cashflow PWA

A production-quality, **offline-first** Progressive Web App that operationalizes a
personal 21-week financial plan: fund an **apartment**, run a **business pilot**,
and buy a **car** — one weekly check-in at a time.

It is a **single-user, local-only tool**. There is **no backend, no auth, no
analytics, and no external API calls at runtime**. Every byte of your data lives
on your device in IndexedDB. The only network request the app ever makes is the
service-worker checking for an app update.

---

## Highlights

- **Weekly waterfall engine** — income is allocated in order (living → emergency →
  priority goal → buffer) with tier-aware rules (defensive / normal / windfall).
- **Live checkpoints** at weeks 4, 8, 12, 16, 21 with auto-evaluated criteria and
  plain-language remediation.
- **Car gate** — a five-point live checklist gating the car purchase, with a
  December-vs-April recommendation.
- **Business tracker** — daily sales log, spend log against a hard **stop-loss
  cap**, unit economics (profit/cup, break-even cups, spoilage, capture rate).
- **Simulator** — sliders for average income, weeks, and goal variants → capacity
  vs. need with an AGGRESSIVE-OK / TIGHT / DELAY-OR-DOWNSIZE verdict.
- **Fully offline** — installable, works with no connection, all data + charts
  render offline.
- **Privacy-first** — JSON/CSV export, JSON import (round-trip restore), on-device
  storage indicator, backup reminder when data ages past 3 months.

---

## Tech stack

Vite · React 19 · TypeScript (strict) · Tailwind CSS v4 · vite-plugin-pwa
(Workbox) · Dexie (IndexedDB) · Zustand · Recharts · Vitest + Testing Library ·
date-fns.

The **financial engine is a pure, framework-free module** (`src/engine/`) driven
entirely by a single config object (`src/config/`). There are no magic numbers in
the UI. It is fully unit-tested.

---

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
```

### Scripts

| Command             | What it does                                        |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Start the dev server                                |
| `npm run build`     | Type-check (`tsc --noEmit`) then production build    |
| `npm run preview`   | Serve the production build locally                  |
| `npm test`          | Run the full Vitest suite once                      |
| `npm run test:watch`| Watch-mode tests                                    |
| `npm run icons`     | Regenerate the maskable PWA icons                   |

---

## Deploying (any static HTTPS host)

The build output in `dist/` is 100% static and works on any HTTPS host —
**Netlify, Vercel, GitHub Pages, Cloudflare Pages**, etc. HTTPS is required for
service-worker install.

- **Netlify / Vercel:** build command `npm run build`, publish directory `dist`.
- **GitHub Pages:** build, then publish `dist/`. If hosting under a sub-path
  (e.g. `user.github.io/runway21/`), set Vite's `base` in `vite.config.ts` to
  `'/runway21/'` and rebuild.
- **Any host:** upload `dist/` and serve `index.html` as the SPA fallback.

### Installing on iOS

iOS doesn't show an install prompt — install manually:

1. Open the site in **Safari**.
2. Tap the **Share** button → **Add to Home Screen**.
3. Launch from the new home-screen icon; it runs standalone (fullscreen), and all
   data is stored on-device.

> **iOS note:** Web notifications only work when the app is **installed to the
> home screen** (iOS 16.4+). Outside an installed PWA the reminder toggle
> degrades gracefully — everything else works identically.

---

## Privacy & data

- No accounts, no servers, no telemetry, no third-party requests at runtime.
- Data is stored in IndexedDB (`Runway21DB`) via Dexie, with a **versioned schema**
  ready for non-destructive migrations.
- **Back up regularly:** Settings → *Export JSON* (full backup) or *Export CSV*
  (weekly ledger). *Import JSON* restores a full backup. The app nudges you to
  export once your data is older than three months.

---

## Documentation

- **[docs/RULES_TO_CODE.md](docs/RULES_TO_CODE.md)** — how each rule in the plan
  maps to a specific engine function, with the reference figures the tests lock in.
- **[docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md)** — every assumption made where the
  brief left room for judgement.

---

## Project structure

```
src/
  config/       # AppConfig types + defaults + presets (single source of truth)
  engine/       # PURE financial engine (no React, no DB) + unit tests
    __tests__/
  db/           # Dexie schema (IndexedDB persistence)
  store/        # Zustand store + live derivation selectors (+ tests)
  screens/      # Onboarding, Dashboard, Check-in, Goals, Checkpoints,
                #   Car Gate, Business, Simulator, Settings
  components/   # Shared UI primitives (Card, Button, ProgressBar, Badge, …)
  pwa/          # Service-worker update prompt + local notifications
  utils/        # Backup / export helpers
scripts/        # Icon generator (dependency-free PNG encoder)
```

---

## How data recomputes (the §11 guarantee)

Nothing is stored incrementally. Goal balances, the emergency fund, tiers,
checkpoints, and the car gate are **all derived on every read** from the
source-of-truth records (weeks, ledgers, business logs) in
`src/store/selectors.ts`. Editing a past week therefore recomputes every
downstream aggregate automatically — this is covered by tests.

---

## Testing

```bash
npm test
```

Covers every engine function — the waterfall at incomes 500 / 650 / 800 / 1,100,
the scenario math (826 and 683 required-weekly figures), each checkpoint with
passing and failing data, car-gate combinations, break-even cups — plus the
recompute-on-edit behaviour and a UI smoke test.
