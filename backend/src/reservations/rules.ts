import { BadRequestException } from '@nestjs/common';

// Pure rules (no database), so they are easy to unit test.
const HOUR = 3_600_000;

// startAt at least 1 hour from now, endAt after startAt, at most 7 days long.
export function checkWindow(
  startAt: Date,
  endAt: Date,
  now = Date.now(),
): void {
  if (startAt.getTime() < now + HOUR)
    throw new BadRequestException('startAt must be at least 1 hour from now');
  if (endAt <= startAt)
    throw new BadRequestException('endAt must be after startAt');
  if (endAt.getTime() - startAt.getTime() > 7 * 24 * HOUR)
    throw new BadRequestException('A reservation can last at most 7 days');
}

// The most units in use at the same moment. The peak is always at the start of
// some window, so it is enough to sum the windows that contain each start.
export function peakUnits(
  windows: { startAt: Date; endAt: Date; quantity: number }[],
): number {
  let peak = 0;
  for (const w of windows) {
    const total = windows
      .filter((o) => o.startAt <= w.startAt && o.endAt > w.startAt)
      .reduce((sum, o) => sum + o.quantity, 0);
    peak = Math.max(peak, total);
  }
  return peak;
}
