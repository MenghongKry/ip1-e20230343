# LoanlyLab · frontend

Vue 3 + TypeScript (strict) + Vite, with Vue Router and Pinia. Until the NestJS
API exists (Check 3–4), data comes from a mock API served by
[json-server](https://github.com/typicode/json-server).

## Run it

```bash
npm install
cp .env.example .env      # API URL and the artificial delay
npm run mock              # mock API on http://localhost:3001 (terminal 1)
npm run dev               # app on http://localhost:5173      (terminal 2)
```

`npm run mock` creates `mock/db.json` from `mock/seed.mjs` the first time.
`npm run mock:reset` rebuilds it (dates are relative to now, so there are
always upcoming and overdue reservations). json-server writes changes into
`db.json`, so it is git-ignored.

Demo accounts (password `password123` for all, mock only):

| Email | Role | Notes |
| --- | --- | --- |
| dara@student.itc.edu.kh | Student | 2 active reservations, can still book |
| malis@student.itc.edu.kh | Student | 3 active, shows the "max 3" rule |
| new@student.itc.edu.kh | Student | no reservations, shows the empty state |
| staff@itc.edu.kh | Lab staff | approve / reject, pick-up / return, overdue, manage equipment |
| admin@itc.edu.kh | Admin | everything staff can do, plus labs and users |

## Checks

```bash
npm run type-check   # vue-tsc, strict mode
npm run lint:check   # oxlint + ESLint, no auto-fix
npm run lint         # same, with --fix
npm run build        # type check + production build
npm run test:unit    # Vitest (watch mode; add -- --run for a single run)
npm run format       # Prettier (no semicolons, single quotes, 100 cols)
```

## Seeing the three states

- **Loading:** every request waits `VITE_MOCK_DELAY` ms (600 by default), so a
  spinner and skeleton cards show on each page.
- **Empty:** search for something that does not exist, or log in as
  `new@student.itc.edu.kh` and open *My reservations*.
- **Error:** stop `npm run mock` and reload any page. The error box has a
  *Try again* button.

## Structure

```
mock/seed.mjs            seed data → mock/db.json
src/types.ts             User, Lab, Equipment, Reservation, ReservationItem
src/api/http.ts          fetch wrapper, ApiError, mock delay
src/api/*.service.ts     one service per resource (the only code that knows URLs)
src/stores/              Pinia: auth, equipment, reservations, users
src/utils/               availability, validation rules, date formatting
src/utils/__tests__/     Vitest unit tests
src/components/          StatusBadge, EquipmentCard, Loading/Empty/ErrorState
src/views/               one view per route
src/router/index.ts      routes + role guard
```

## Routes

| Path | View | Access |
| --- | --- | --- |
| `/equipment` | Catalogue with search, filters, 12 per page | everyone |
| `/equipment/:id` | Detail + availability for a chosen window | everyone |
| `/login` | Login form (validated) | everyone |
| `/reservations/new` | Reservation form (validated) | student |
| `/reservations` | My reservations, cancel | student |
| `/staff/requests` | Approve / reject (with reason) | staff, admin |
| `/staff/overdue` | Overdue list | staff, admin |
| `/:pathMatch(.*)*` | 404 | everyone |
