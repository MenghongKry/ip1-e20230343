# LoanlyLab ERD (M2)

The database behind the API, generated from [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma).
GitHub draws the diagram below (Mermaid). PK = primary key, FK = foreign key, UK = unique.

```mermaid
erDiagram
    User ||--o{ Reservation : "makes (1-N)"
    Lab ||--o{ Equipment : "holds (1-N)"
    Reservation ||--|{ ReservationItem : "has 1-10 (1-N)"
    Equipment ||--o{ ReservationItem : "appears in (1-N)"

    User {
        int id PK "auto-increment"
        varchar email UK "max 100"
        string passwordHash "bcrypt, never returned"
        varchar name "2-50"
        varchar studentId UK "e20XXXXXX, null for staff/admin"
        Role role "STUDENT | STAFF | ADMIN"
        boolean isActive
        datetime lastLoginAt "nullable"
        datetime deletedAt "soft delete, nullable"
        datetime createdAt
        datetime updatedAt
    }
    Lab {
        int id PK "auto-increment"
        varchar name UK "2-50"
        varchar building
        varchar room
        datetime createdAt
        datetime updatedAt
    }
    Equipment {
        int id PK "auto-increment"
        int labId FK "onDelete Restrict"
        varchar name "2-100"
        varchar category
        varchar description "default empty"
        int totalUnits "1-100"
        EquipmentStatus status "ACTIVE | MAINTENANCE | ARCHIVED"
        datetime createdAt
        datetime updatedAt
    }
    Reservation {
        int id PK "auto-increment"
        int studentId FK "users.id, onDelete Restrict"
        datetime startAt
        datetime endAt
        varchar purpose "10-300"
        ReservationStatus status "PENDING ... RETURNED"
        varchar rejectReason "nullable"
        datetime pickedUpAt "nullable"
        datetime returnedAt "nullable"
        ReturnCondition returnCondition "OK | DAMAGED, nullable"
        varchar returnNote "nullable"
        datetime createdAt
        datetime updatedAt
    }
    ReservationItem {
        int id PK "auto-increment"
        int reservationId FK "onDelete Cascade"
        int equipmentId FK "onDelete Restrict"
        int quantity "1-5"
    }
```

## Relations

| Relation | Type | Where the key is | On delete |
| --- | --- | --- | --- |
| User → Reservation | 1-N | `Reservation.studentId` | Restrict: reservations are history, users are soft-deleted |
| Lab → Equipment | 1-N | `Equipment.labId` | Restrict: a lab with equipment cannot be deleted (409) |
| Reservation ↔ Equipment | **N-N** through `ReservationItem` (with `quantity`) | `ReservationItem.reservationId`, `.equipmentId`, unique together | Cascade from Reservation, Restrict from Equipment (archive instead) |

## Design notes

- **Ids are numbers** (`SERIAL`: 1, 2, 3… given out by PostgreSQL), so URLs stay short (`/equipment/8`). They are easy to guess, so the API must check who may see each row (a student only sees their own reservations, week 10 guards for the rest).
- **Why a join table:** one reservation can hold several items and one item is in many reservations. The join table also carries `quantity`, so it is a real entity, not just two ids.
- **No `unitsInUse` column:** free units depend on the time window asked for, so they are computed from overlapping APPROVED and CHECKED_OUT reservations (`GET /equipment/:id/availability`), not stored.
- **Indexes:** `Equipment(labId)`, `Equipment(status)`, `Reservation(studentId, status)` for "my reservations" and the max-3 rule, `Reservation(status, startAt, endAt)` for availability and the overdue list, `ReservationItem(equipmentId)`.
- **Transactions** (where two writes must succeed or fail together, or a check must not race):
  creating a reservation (max-3 check + insert with items, student row locked), approving (free-units check + status change, equipment rows locked), returning DAMAGED (status RETURNED + equipment to MAINTENANCE).
- Status changes use a conditional update (`updateMany` with the allowed "from" statuses in `where`), the same idea as the week 9 seat booking: two staff clicking at once cannot both win.
