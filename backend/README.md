# LoanlyLab backend (NestJS API)

The backend of LoanlyLab. Read [`../docs/api-contract.md`](../docs/api-contract.md) first: it is the
specification for every endpoint. Data is kept **in memory** for now (it resets when the server
restarts); it moves to PostgreSQL with Prisma later.

Requires Node 24 LTS (npm 11).

```bash
npm install
npm run start:dev    # http://localhost:3000, restarts when you save
npm test             # unit tests (services)
npm run test:e2e     # HTTP tests (status codes, validation)
npm run build        # type-check and compile to dist/
```

`requests.http` has one valid and one invalid request per endpoint, for the VS Code REST Client extension.

## Modules

| Module | Status |
| --- | --- |
| `equipment` | Done, in memory: list with search and filters, get, create, update, delete |
| `labs`, `reservations`, `users`, `auth` | Next (see the contract) |
