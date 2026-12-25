# LoanlyLab backend (NestJS API)

The backend of LoanlyLab. Read [`../docs/api-contract.md`](../docs/api-contract.md) first: it is the
specification for every endpoint. Data is stored in **PostgreSQL** through **Prisma**;
the tables are drawn in [`../docs/ERD.md`](../docs/ERD.md).

Requires Node 24 LTS (npm 11) and Docker (for PostgreSQL).

## First time

```bash
cp .env.example .env        # DATABASE_URL points at the Docker database (port 5433)
docker compose up -d        # PostgreSQL 17 with two databases: loanlylab and loanlylab_test
npm install                 # also runs `prisma generate` (typed client in src/generated)
npx prisma migrate dev      # creates the tables from prisma/migrations
npx prisma db seed          # 5 users, 3 labs, 16 equipment, 8 reservations
npm run start:dev           # http://localhost:3000, restarts when you save
```

No Docker? Install PostgreSQL 17, create the databases `loanlylab` and `loanlylab_test`,
and change the user, password and port in `.env` and `.env.test`.

## Every day

```bash
docker compose up -d        # if the database is not running
npm run start:dev
npx prisma studio           # look at the data in the browser
npm run db:reset            # wipe the database, re-run every migration and the seed
```

After changing `prisma/schema.prisma`: `npx prisma migrate dev --name <what-changed>`
(writes a new SQL file in `prisma/migrations/`, which is committed, and runs it).

## Tests

```bash
npm test                    # unit tests (pure rules, no database)
npm run test:e2e            # HTTP tests against loanlylab_test (reset to the seed before each test)
npm run build               # type-check and compile to dist/
```

`requests.http` has one valid and one invalid request per endpoint, for the VS Code REST Client extension.

## Demo data

Every seeded account has the password `password123` (stored as a bcrypt hash).
Ids are whole numbers that PostgreSQL gives out (`SERIAL`): users 1-5, labs 1-3, equipment 1-16
(same numbers as the M1 mock), reservations 1-8. The seed restarts the numbering at 1 every time,
so these ids never change. A new row gets the next number (the 17th equipment item is `17`).

| User id | Email | Role |
| --- | --- | --- |
| 1 | hong@student.itc.edu.kh | STUDENT (2 active reservations) |
| 2 | malis@student.itc.edu.kh | STUDENT (3 active: the maximum) |
| 3 | new@student.itc.edu.kh | STUDENT (none) |
| 4 | hong.staff@itc.edu.kh | STAFF |
| 5 | hong.admin@itc.edu.kh | ADMIN |

**Until login exists (week 10)** the client says who it is with an `X-User-Id: <user id>` header,
for example `X-User-Id: 1`. It is needed to create or cancel a reservation, and makes `GET /reservations` show only a student's own.

## Modules

| Module | Status |
| --- | --- |
| `equipment` | PostgreSQL: list with search and filters, get, availability, create, update, delete |
| `labs` | PostgreSQL: list, get, create, update, delete |
| `reservations` | PostgreSQL: list, overdue, get, create, cancel, approve, reject, pickup, return |
| `users`, `auth` | Week 10 (login with JWT, roles, guards) |
