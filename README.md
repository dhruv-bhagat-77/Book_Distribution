# Book distribution – stock & sales

Vue 3 + TypeScript app for distributing items such as the Bhagavad Gita: manage items with buy/sell prices,
record purchases and sales (Cash or GPay), and see stock and sales reports. Glassmorphism UI with a
collapsible sidebar (off-canvas drawer on mobile).

## Tech stack

| Concern        | Choice                                   |
| -------------- | ---------------------------------------- |
| Framework      | Vue 3 (`<script setup>`, Composition API) |
| Language       | TypeScript (strict, `vue-tsc`)            |
| State          | Pinia (setup stores)                      |
| Routing        | Vue Router 4 (hash history, lazy routes)  |
| Build          | Vite 6                                    |
| Tests          | Vitest                                    |
| Lint / format  | ESLint 9 (flat config) + Prettier         |

## Install and deploy

The app is an installable **PWA** (icon, full-screen, auto-updates). It deploys to **Vercel**; the API goes to a
.NET/Docker host. Step-by-step: [DEPLOY.md](DEPLOY.md). Icons are generated from `public/icon.svg` with
`npm run icons`.

## Scripts

```
npm install          # install dependencies
npm run dev          # start dev server (forwards /api to the API on port 5004)
npm run build        # type-check + production build (dist/)
npm run build:api    # build into ../BookDistributionApi/BookDistributionApi/wwwroot
npm run preview      # serve the production build
npm run type-check   # TypeScript only
npm run test         # unit tests
npm run lint         # ESLint (auto-fix)
npm run format       # Prettier
```

## Project structure

```
src/
├── app/
│   ├── navigation.ts            # sidebar menu (groups, labels, icons)
│   └── router/                  # routes + typed route meta
├── assets/styles/               # tokens.css, base.css, layout.css, components.css
├── components/ui/               # reusable UI: AppIcon, KpiCard, ConfirmDialog, SegmentedControl,
│                                #   SearchInput, EmptyState, PaymentSplitBar, AppToast
├── composables/                 # useConfirm
├── core/                        # framework-free domain layer
│   ├── constants/               # payment modes, storage keys, currency
│   ├── services/api.client.ts   # calls to BookDistributionApi (sends the day pass)
│   ├── services/storage.service.ts  # settings kept on this device (day pass, last person, sidebar)
│   ├── types/                   # Item, Purchase, Sale, StockLine, Result…
│   └── utils/                   # calc, cash (+ tests), format, sort, result
├── features/                    # one folder per business area
│   ├── cash/views/              # cash note/coin counter
│   ├── dashboard/views/
│   ├── items/{views,components}/
│   ├── purchases/{views,components}/
│   ├── returns/{views,components}/  # Return stock: books given back to the supplier or temple
│   ├── session/PinScreen.vue    # today's PIN, loading and connection-error screen
│   ├── admin/                   # Admin area: daily PIN and payment QR (admin password)
│   ├── sales/{views,components}/
│   └── reports/views/           # stock report, sales report
├── layouts/                     # AppLayout + AppSidebar + AppTopbar
├── stores/                      # Pinia: items, purchases, sales, cash, inventory (derived), session, ui
├── App.vue
└── main.ts
```

### Layering rules

- **core/** has no Vue imports: pure types, calculations and persistence. Business math lives in
  `core/utils/calc.ts` and is unit-tested.
- **stores/** own state and validation; every mutation returns a `Result` (`{ ok, value } | { ok, error }`).
- **features/** contain views and feature-specific components; they talk to stores, never to storage.
- **components/ui/** are presentational and reusable across features.

### Data and storage

All shared data (items, purchases, sales, cash counts) is stored by **BookDistributionApi**
(`../BookDistributionApi`, ASP.NET Core + PostgreSQL), so every member sees the same stock and sales.

- The PIN **changes every day at 4:00 AM**. Each device asks for today's PIN and keeps only a day pass that
  ends at the next 4:00 AM, then asks again. "Lock this device" ends the pass at once.
- **Payment QR**: the admin uploads the UPI/GPay QR in the **Admin** area (admin password). On **Sell**,
  choosing GPay shows **Show payment QR**, which opens the QR full-screen with the amount for the customer to scan.
- The **Admin** area (sidebar → Admin, or "Admin: daily PIN and payment QR" on the PIN screen) opens with the
  admin password and shows today's and tomorrow's PIN to share, plus the payment QR to upload, replace or delete.
- The app loads everything from `/api/snapshot`, then reloads it every 15 seconds and whenever the app is
  opened again, so other members' sales appear without refreshing. The sidebar shows "Synced hh:mm" or
  "Offline".
- Every add/edit/delete goes to the server, which re-checks the rules (stock, prices, required fields).
- See `../BookDistributionApi/README.md` for running, PIN setup and hosting.

### Business rules

- Total = quantity × price (automatic everywhere).
- Buying stock records only the item, quantity and date (no price, person or supplier).
- Every sale records the **Person** (member) who made it. The name is remembered on each device and
  suggested from earlier entries; the Sales report can filter by person and has a "By person" table.
- Each item has a price and an optional sponsored price (e.g. Bhagavad Gita ₹250 / sponsored ₹100). When
  selling, pick Regular or Sponsored and the price fills in; items without a sponsored price show no choice.
- The API loads the price list into an empty database on first run, with stock at 0.
- A sale can't exceed the stock in hand; a purchase can't be reduced or deleted below what was already sold.
- An item can't be deleted while it has purchases or sales.
- Stock remaining = bought − sold, updated automatically on every buy and sell; the Sell and Buy forms
  show stock now and stock after the entry.
- Cash counter: enter how many ₹500, ₹200, ₹100, ₹50, ₹20, ₹10 notes and ₹5, ₹2, ₹1 coins you have; it
  totals them and compares with that day's Cash sales (short / extra / matches). Counts are kept per date.
