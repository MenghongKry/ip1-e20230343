# LoanlyLab

Lab equipment booking for the faculty labs at ITC. Students reserve lab equipment for a time window, and lab staff approve or reject the requests, hand the equipment out, and track returns and overdue items. It replaces the paper sign-out sheets.

Individual project for **Internet Programming I** (I4-GIC, ITC, 2026–2027).

## Student info

| | |
| --- | --- |
| Name | Menghong Kry |
| Student ID | `e20230343` |
| Group | I4-GIC-A |
| Department | Department of Information and Communication Engineering (GIC) |
| Lecturer | Mr. CHUN Thavorac |

## Main features

- Browse and search equipment by lab, category and availability
- Students request 1–5 units of one or more items for a time window, and can cancel
- Lab staff approve or reject requests, record pick-up and return (OK or damaged)
- Overdue list and reservation history
- Admin manages labs, user accounts and sees an activity log

Roles: Guest, Student, Lab staff, Admin.

## Tech stack

- **Frontend:** Vue 3 + TypeScript
- **Backend:** NestJS
- **Database:** PostgreSQL (Prisma), run with Docker Compose

## Docs

- Specification: [docs/SPEC.md](docs/SPEC.md) (Word copy: [docs/LoanlyLab_SPEC.docx](docs/LoanlyLab_SPEC.docx))
- Proposal: [docs/PROPOSAL.md](docs/PROPOSAL.md)
- M1 frontend prototype: [docs/M1-frontend-prototype.md](docs/M1-frontend-prototype.md) · wireframes in [docs/wireframes/](docs/wireframes/) · screenshots in [docs/screenshots/](docs/screenshots/)

## Getting started

Frontend prototype (mock API, no backend yet). Needs Node 22.18+ or 24.12+.

```bash
cd frontend
npm install
cp .env.example .env
npm run mock   # terminal 1: json-server on :3001
npm run dev    # terminal 2: http://localhost:5173
```

Details and demo accounts: [frontend/README.md](frontend/README.md). Backend setup will be added at Check 3.
