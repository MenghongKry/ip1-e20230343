import { IsISO8601 } from 'class-validator';

// GET /equipment/:id/availability?startAt=2026-12-20T09:00:00Z&endAt=2026-12-20T12:00:00Z
export class AvailabilityQuery {
  @IsISO8601({ strict: true })
  startAt: string;

  @IsISO8601({ strict: true })
  endAt: string;
}
