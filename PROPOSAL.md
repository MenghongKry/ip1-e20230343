# Project Proposal: LoanlyLab

| | |
| --- | --- |
| Student | Hong · `<STUDENT_ID>` · I4-GIC `<GROUP>` |
| Course | Internet Programming I · ITC · 2026–2027 · Mr. CHUN Thavorac |
| Domain | Lab equipment booking (from the approved list) |
| Repository | `ip1-<student-id>` |
| Stack | Vue 3 + TypeScript · NestJS 11 · PostgreSQL + Prisma (Docker Compose) |
| Date | 2026-11-15 |

---

## 1. Problem statement

Faculty labs at ITC lend equipment (oscilloscopes, Arduino kits, multimeters, cameras) through paper sign-out sheets, so students cannot see what is free before walking to the lab, and two people can be promised the same unit. Lab staff also have no reliable way to know who has which item, when it is due back, or which items came back damaged.

**LoanlyLab** is a web app where students reserve equipment for a time window and lab staff approve requests, record pick-up and return, and see overdue items.

## 2. Target users and roles

Target users are ITC students who borrow lab equipment and the technicians and managers who run the faculty labs.

| Role | Who | Main permissions |
| --- | --- | --- |
| Guest | Anyone not logged in | Browse and search equipment, check availability |
| Student | ITC student with an account | Reserve equipment, cancel own reservations, see own history |
| Lab staff | Lab technician or assistant | Manage equipment, approve or reject requests, record pick-up and return, see overdue items |
| Admin | Faculty lab manager | Everything lab staff can do, plus manage labs and user accounts |

## 3. User stories

★ = one of the three most important stories (acceptance criteria in section 4).
Priority: **M** = must-have (MVP), **N** = nice-to-have.

| ID | As a… | I want to… | So that… | Priority |
| --- | --- | --- | --- | --- |
| US1 | Guest / Student | browse and search equipment by lab, category and availability (12 per page) | I can find what I need without going to the lab | M |
| US2 | Guest | register and log in | I can make reservations under my own account | M |
| US3 | Guest / Student | see how many units of an item are free for a chosen time window | I know whether a request can succeed before I send it | M |
| US4 ★ | Student | request 1–5 units of one or more items for a time window, with a purpose | I can book equipment for my lab work or project | M |
| US5 ★ | Lab staff | approve or reject pending requests, with a reason when rejecting | equipment is never promised twice and students know why a request failed | M |
| US6 ★ | Lab staff | record pick-up and return (with the item's condition) and see an overdue list | I always know who has what, what is late, and what came back damaged | M |
| US7 | Student | see my reservations and their status, and cancel one that is pending or approved | I can track my requests and free units I no longer need | M |
| US8 | Lab staff | create, edit and retire equipment | the catalogue matches what is really in the lab | M |
| US9 | Admin | manage labs and user accounts (create staff, change roles, deactivate) | the right people have the right access | M |
| US10 | Admin | see an activity log of important actions, filtered by user, action and date | I can find out who changed what and when | N |

## 4. Acceptance criteria (top 3 stories)

**US4 · Request a reservation**
- Quantity per item is 1–5 and purpose is 10–300 characters; otherwise the API returns 400 and the form shows the message under the field.
- The window starts at least 1 hour from now, ends after it starts, and lasts at most 7 days; otherwise 400 with a matching message.
- Asking for more units than are free returns 409 "Only N units of <name> are free for that time".
- A 4th active reservation (pending, approved or checked out) returns 409 "You already have 3 active reservations".
- A new reservation has status PENDING and appears in the staff request list.

**US5 · Approve or reject a request**
- Approve re-checks free units inside one database transaction; if they ran out, it returns 409 "Not enough free units to approve" and the reservation stays PENDING.
- Reject requires a reason of 5–200 characters, which the student sees on the reservation.
- Approving or rejecting a reservation that is not PENDING returns 409.
- A student calling approve or reject gets 403.

**US6 · Pick-up, return and overdue**
- Pick-up is allowed only for APPROVED reservations, from 30 minutes before the start; it sets the status to CHECKED_OUT.
- Return is allowed only for CHECKED_OUT reservations and requires a condition (OK or DAMAGED); a DAMAGED return requires a note and moves the equipment to MAINTENANCE.
- `/staff/overdue` lists CHECKED_OUT reservations whose end time has passed, most overdue first, with the student's name and hours late.
- Any other status change returns 409 "Cannot change reservation from X to Y".

Acceptance criteria for the other stories are in `docs/SPEC.md` section 8.

## 5. MVP scope

**Must-have (MVP, done by Check 7)**
- US1–US9: catalogue with search, filters and pagination; register and login; availability check; request, cancel, approve, reject, pick-up, return; overdue list; equipment CRUD; admin management of labs and users.
- JWT login with bcrypt-hashed passwords; guards on both frontend routes and backend endpoints.
- Validation on every create and update (class-validator, global `ValidationPipe`).
- E2E tests (Jest + Supertest) and component tests (Vitest) for the key flows.
- Seed data and a README that gets a fresh clone running in under 10 minutes.

**Nice-to-have (only after the MVP works)**
- US10: activity log for admins.
- Stretch feature: equipment photo upload (see section 7).
- Calendar view of an item's bookings.
- Email reminder the day before a reservation is due back.

**Out of scope**: payments or fines, barcode scanning, booking the lab room itself, tracking individual units by serial number.

## 6. Data model

Main CRUD entity: **Equipment**.

| Entity | Main attributes | Relations |
| --- | --- | --- |
| User | id, email (unique), name, studentId, passwordHash, role (`STUDENT`, `STAFF`, `ADMIN`), isActive, createdAt | has many Reservations |
| Lab | id, name (unique), building, room | has many Equipment |
| Equipment | id, labId, name, category, description, totalUnits, status (`ACTIVE`, `MAINTENANCE`, `RETIRED`), imageUrl (stretch) | belongs to Lab; has many ReservationItems |
| Reservation | id, studentId, startAt, endAt, purpose, status (`PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`, `CHECKED_OUT`, `RETURNED`), rejectReason, pickedUpAt, returnedAt, returnCondition, returnNote | belongs to User; has many ReservationItems |
| ReservationItem | id, reservationId, equipmentId, quantity | belongs to Reservation and to Equipment |

One-to-many relations: Lab → Equipment, User → Reservation, Reservation → ReservationItem, Equipment → ReservationItem. Reservation and Equipment are many-to-many through ReservationItem.

If US10 is built, it adds an **AuditLog** entity (actorId, action, entityType, entityId, details, createdAt) that belongs to User.

```
Lab 1──* Equipment 1──* ReservationItem *──1 Reservation *──1 User
```

## 7. Stretch feature

**Equipment photo upload.** Lab staff can upload one photo per equipment item (JPEG or PNG, max 2 MB), shown on the catalogue card and the detail page. It is one of the course's advanced features (file upload) and goes beyond the search and pagination that are already in the MVP. Its limits (wrong file type, file too large, student trying to upload) get their own acceptance criteria and tests.

## 8. Which story was cut from the MVP, and why

I cut **US10, the admin activity log**. It is useful for accountability, but it does not help a student borrow equipment or help staff get it back, which is the core of the app. It also costs more than it looks: every service would have to write a log row in the same transaction as its change, so it touches every module and every test. No minimum requirement depends on it, because the reservation already keeps its own timestamps (created, picked up, returned) and reject reason. I will add it after the MVP if there is time.

## 9. Milestones

| Check | Week | Goal |
| --- | --- | --- |
| 1 | 4 | SPEC, wireframes, static Vue screens |
| 2 | 6 | Router, Pinia stores on mock data, reservation form with validation |
| 3 | 8 | NestJS modules in memory, DTOs, `API.md`, `requests.http` |
| 4 | 10 | Prisma schema, migrations, seed; Vue calls the real API |
| 5 | 12 | Auth, roles, guards, admin user management |
| 6 | 14 | E2E and unit tests, search + pagination, CI, security checklist |
| 7 | 16 | All stories marked, README final, live change task; stretch feature if time allows |
