# AI log

One entry per meaningful AI use. Format from the project guideline: what I asked, what I kept, what I rejected and why, and how I checked it.

Lines marked **(to confirm)** are notes I still need to check and rewrite in my own words before the check.

## 2026-10-25 · Choosing the domain and writing the first spec

Tool: Claude (claude.ai)
Asked: compare project ideas and draft a spec as a 9-section SRS (purpose/scope, functional and non-functional requirements, architecture, data, user docs, testing, acceptance criteria, timeline).
Kept: the "Lab equipment booking" domain from the approved list, the roles (Guest, Student, Lab staff, Admin), the entities (User, Lab, Equipment, Reservation, ReservationItem, AuditLog), the reservation states PENDING → APPROVED → CHECKED_OUT → RETURNED (+ REJECTED, CANCELLED) and the max 3 active reservations rule.
Rejected: two earlier drafts, a campus shop and an event-ticket app ("CampusTix"), both with ABA PayWay payments. Payments add a lot of work that the guideline does not grade, so I dropped them. The drafts are not in this repo.
Checked by: compared the spec against the guideline's minimum requirements (2+ roles, 3+ related entities, full CRUD, JWT login, search + pagination, tests).

## 2026-11-15 · M1 frontend prototype

Tool: Claude (claude.ai)
Asked: build the M1 prototype from the spec: wireframes, Vue 3 + TypeScript (strict) + Vite, routes, a validated form, Pinia stores, a service layer and a json-server mock API, with loading, empty and error states. Then 7 more pages: register, staff reservations, staff equipment list, equipment form, admin labs and admin users.
Kept: the structure (src/api for services, src/stores for Pinia, src/utils for availability and validation rules, src/views per route), the 16 routes with the role guard, the reservation form validation rules, the seed data in mock/seed.mjs and the M1 notes in docs/M1-frontend-prototype.md.
Rejected / changed: kept my own Balsamiq wireframes (docs/wireframes/LoanlyLab.bmpr and img/) next to the AI's low-fi ones. Kept my own Vitest + Prettier setup from create-vue instead of only ESLint/oxlint, and had the code reformatted to my Prettier style. **(to confirm: anything in the UI or rules you changed)**
Checked by: npm run type-check, npm run lint:check, npm run test:unit and npm run build all pass. Clicked through as student, staff and admin with the demo accounts, and stopped the mock server to see the error state. **(to confirm: do this yourself before the check)**