# LoanlyLab API contract (M2)

Base URL: `http://localhost:3000`. All bodies are JSON. Errors use Nest's format:
`{ "statusCode": 400, "message": ["..."], "error": "Bad Request" }`.

Ids are whole numbers given out by the database (`1`, `2`, `3`…); an id in a URL that is not a whole number from 1 (`abc`, `0`, `1.5`) is 400. In a JSON body an id is a number (`"labId": 2`), not a string. Times are ISO 8601 in UTC.
Every body is validated with a DTO; a field that is not listed below is refused with 400.
The same shapes are in `frontend/src/types.ts` and `frontend/mock/db.json` (M1).

## Resources

**User**: `id` (int), `email` (valid email, ≤ 100 chars, unique), `name` (2–50 chars),
`studentId` (`e20` + 5–6 digits, e.g. `e20230343`; required on register, `null` for staff and admin),
`role` (`STUDENT` | `STAFF` | `ADMIN`, set by the server), `isActive` (boolean, set by the server).
`password` (8–72 chars) is write-only: it is never in a response.

**Lab**: `id` (int), `name` (2–50 chars, unique), `building` (1–50 chars), `room` (1–20 chars).

**Equipment**: `id` (int), `labId` (int, an existing lab), `name` (2–100 chars), `category` (1–50 chars),
`description` (≤ 500 chars, optional, `""` if not sent), `totalUnits` (int 1–100),
`status` (`ACTIVE` | `MAINTENANCE` | `ARCHIVED`, optional, `ACTIVE` if not sent).

**Reservation**: `id` (int), `studentId` (int, a users.id, set by the server from the logged-in user),
`startAt` (ISO 8601, at least 1 hour from now), `endAt` (ISO 8601, after `startAt`, at most 7 days later),
`purpose` (10–300 chars), `items` (1–10 ReservationItems, each equipment at most once),
`status` (`PENDING` | `APPROVED` | `REJECTED` | `CANCELLED` | `CHECKED_OUT` | `RETURNED`, set by the server),
`rejectReason` (5–200 chars or `null`), `createdAt`, `pickedUpAt`, `returnedAt` (ISO 8601, set by the server),
`returnCondition` (`OK` | `DAMAGED`), `returnNote` (≤ 300 chars; required when `DAMAGED`).

**ReservationItem**: `equipmentId` (int, an existing item that is ACTIVE), `quantity` (int 1–5).

**Availability** (computed, not stored): `equipmentId`, `totalUnits`, `unitsInUse`, `freeUnits`.
Units in use = sum of `quantity` in APPROVED or CHECKED_OUT reservations whose window overlaps.
Equipment in MAINTENANCE or ARCHIVED has 0 free units.

Rules: a student has at most 3 active reservations (PENDING, APPROVED or CHECKED_OUT).
Status changes follow `PENDING → APPROVED → CHECKED_OUT → RETURNED`, plus `PENDING → REJECTED`
and `PENDING/APPROVED → CANCELLED`; any other change is 409.
A CHECKED_OUT reservation whose `endAt` has passed is overdue (computed, not stored).

## Endpoints

Access: **Public** = no login. Otherwise a JWT is needed (`Authorization: Bearer <token>`):
no token or a bad token is **401**, a logged-in user with the wrong role is **403**.
Login is added in week 10; the roles are decided now and the routes are built so a guard can be added.
Until then the client identifies itself with an `X-User-Id: <users.id>` header, e.g. `X-User-Id: 1` (400 if it is not an id; needed to create or cancel a reservation; makes `GET /reservations` show only a student's own).

| Method | Path | Body | Success | Errors | Access |
| --- | --- | --- | --- | --- | --- |
| POST | `/auth/register` | email, name, studentId, password | 201 User (role STUDENT) | 400, 409 email in use | Public |
| POST | `/auth/login` | email, password | 200 `{ accessToken, user }` | 400, 401 wrong email or password, 403 deactivated | Public |
| GET | `/auth/me` | | 200 User | 401 | Any role |
| GET | `/labs` | | 200 Lab[] sorted by name | | Public |
| GET | `/labs/:id` | | 200 Lab | 404 | Public |
| POST | `/labs` | name, building, room | 201 Lab | 400, 409 name exists | Admin |
| PATCH | `/labs/:id` | any Lab field except id | 200 Lab | 400, 404, 409 name exists | Admin |
| DELETE | `/labs/:id` | | 204 | 404, 409 lab still has equipment | Admin |
| GET | `/equipment?search=&labId=&category=&status=` | | 200 Equipment[] sorted by name; ARCHIVED hidden unless `status=ARCHIVED` | 400 bad status | Public (`status=ARCHIVED`: Staff, Admin) |
| GET | `/equipment/:id` | | 200 Equipment | 404 | Public |
| GET | `/equipment/:id/availability?startAt=&endAt=` | | 200 Availability | 400 bad window, 404 | Public |
| POST | `/equipment` | labId, name, category, totalUnits, description?, status? | 201 Equipment | 400 invalid or unknown field, 400 lab does not exist | Staff, Admin |
| PATCH | `/equipment/:id` | any Equipment field except id | 200 Equipment | 400, 404, 409 totalUnits below units reserved | Staff, Admin |
| DELETE | `/equipment/:id` | | 204 | 404, 409 has reservations (archive it instead) | Staff, Admin |
| GET | `/reservations?status=` | | 200 Reservation[] newest first | 400 bad status | Student (own only), Staff, Admin (all) |
| GET | `/reservations/overdue` | | 200 Reservation[] most overdue first | | Staff, Admin |
| GET | `/reservations/:id` | | 200 Reservation | 404 (also another student's) | Student (own), Staff, Admin |
| POST | `/reservations` | startAt, endAt, purpose, items[] | 201 Reservation (PENDING) | 400, 409 not enough free units, 409 already 3 active | Student |
| POST | `/reservations/:id/cancel` | | 200 Reservation (CANCELLED) | 404, 409 not PENDING or APPROVED | Student (own) |
| POST | `/reservations/:id/approve` | | 200 Reservation (APPROVED) | 404, 409 not PENDING, 409 not enough free units | Staff, Admin |
| POST | `/reservations/:id/reject` | rejectReason | 200 Reservation (REJECTED) | 400, 404, 409 not PENDING | Staff, Admin |
| POST | `/reservations/:id/pickup` | | 200 Reservation (CHECKED_OUT, `pickedUpAt` set) | 404, 409 not APPROVED or more than 30 min before `startAt` | Staff, Admin |
| POST | `/reservations/:id/return` | returnCondition, returnNote? | 200 Reservation (RETURNED, `returnedAt` set); DAMAGED moves the equipment to MAINTENANCE | 400 (note missing when DAMAGED), 404, 409 not CHECKED_OUT | Staff, Admin |
| GET | `/users?search=&role=` | | 200 User[] sorted by name, deleted users hidden | 400 bad role | Admin |
| POST | `/users` | email, name, password | 201 User (role STAFF) | 400, 409 email in use | Admin |
| PATCH | `/users/:id` | role?, isActive? | 200 User | 400, 404, 409 own account | Admin |
| DELETE | `/users/:id` | | 204 (soft delete: `deletedAt` set, reservations kept) | 404, 409 own account | Admin |

Route order: `/reservations/overdue` must be declared before `/reservations/:id`, or Nest reads `overdue` as an id.

Not in this version (added later): authentication and the `/auth` and `/users` routes (week 10), pagination (`?page=&limit=`, week 11),
activity log (FR13), equipment photo (FR14).
