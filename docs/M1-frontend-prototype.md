# M1 · Frontend prototype (week 5)

Code: [`frontend/`](../frontend) · Run instructions: [`frontend/README.md`](../frontend/README.md)

## Checklist

| Item | Where |
| --- | --- |
| Wireframes of the main screens in `docs/` | [`docs/wireframes/`](wireframes) — 6 low-fi screens (catalogue, detail, reservation form, my reservations, staff requests + overdue, login + screen flow). Source: `wireframes.html` |
| Vue 3 + TypeScript app created with Vite; strict mode on; ESLint passes | Created with `create-vue` (Vite). `"strict": true` in `tsconfig.app.json` (plus `noUncheckedIndexedAccess`). `npm run lint:check` and `npm run type-check` pass with 0 problems |
| At least 4 routes, including a detail page with a route parameter | 16 routes in `src/router/index.ts`. Detail page: `/equipment/:id` → `EquipmentDetailView.vue` (the `id` param comes in as a prop) |
| At least one form with client-side validation | `/reservations/new` (`ReservationFormView.vue` + `utils/validation.ts`): quantity 1–5, purpose 10–300 chars, start ≥ 1 h from now, end after start, max 7 days, no duplicate items. Also the login form and the reject-reason box |
| A Pinia store and a service layer calling a mock API | Stores in `src/stores/` (auth, equipment, reservations, users). Services in `src/api/*.service.ts` call json-server through `src/api/http.ts` (`npm run mock`) |
| Loading, empty and error states visible | `LoadingState`, `EmptyState`, `ErrorState` components, used on every list page. See "Seeing the three states" in `frontend/README.md`; screenshots in [`docs/screenshots/`](screenshots) |

## What state lives in the store and what stays inside a component? Why?

**Rule I follow:** state goes in a Pinia store when more than one page needs it,
or when it must survive a route change. State that only one component uses, and
that should reset when you leave the page, stays in that component.

**In the stores**

- `auth`: the logged-in user. The header, the router guard, the login page and
  the reservation pages all need it, and it must survive a reload (saved in
  `localStorage`).
- `equipment`: the catalogue and the labs. The catalogue, the detail page, the
  reservation form and the staff pages all show equipment names and units.
  Keeping it in one place means it is fetched once and reused.
- `reservations`: all reservations, plus derived lists (`mine`, `pending`,
  `overdue`, `myActiveCount`) and the actions that change them (`create`,
  `cancel`, `approve`, `reject`). Availability on the catalogue, detail page and
  form is computed from the same data, so when staff approve a request the free
  units change everywhere without a reload. The business rules (max 3 active,
  not more units than free, allowed status changes) sit next to the data they
  check.
- Each store also keeps its own `status` and `error`, because more than one page
  shows the loading and error state of the same data.

**Inside components**

- Form drafts and field errors (`ReservationFormView`, `LoginView`): only that
  form uses them, and a half-filled form should be thrown away when the user
  leaves.
- Search text, lab, category and page number (`EquipmentListView`): only the
  catalogue uses them. They are kept in the URL query instead of a store, so a
  filtered list can be bookmarked or shared.
- The "check availability" dates on the detail page: a what-if input for that
  page only.
- Pure UI flags: which row is busy, which request has the reject box open, the
  "request sent" banner, the submitting flag.
- The single item on the detail page and its loading/404 state: the page owns
  that one request; the store is only used as a cache (`fetchOne`).

**Why:** a store is global and lives as long as the app. Putting page-only state
there makes it leak between visits (an old form draft or filter would come back)
and makes every component depend on it. Putting shared state in components
would mean fetching the same data on every page and passing it through props,
and pages would get out of sync after a change.
