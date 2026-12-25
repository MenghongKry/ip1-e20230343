import { BadRequestException } from '@nestjs/common';
import { checkWindow, peakUnits } from './rules.js';

const HOUR = 3_600_000;
const now = Date.parse('2026-12-14T08:00:00Z');
const at = (h: number) => new Date(now + h * HOUR);

describe('checkWindow', () => {
  it('accepts a window that starts in 1 hour or more and lasts up to 7 days', () => {
    expect(() => checkWindow(at(1), at(3), now)).not.toThrow();
    expect(() => checkWindow(at(2), at(2 + 7 * 24), now)).not.toThrow();
  });

  it('refuses a start less than 1 hour from now, an end before the start, or more than 7 days', () => {
    expect(() => checkWindow(at(0.5), at(3), now)).toThrow(BadRequestException);
    expect(() => checkWindow(at(5), at(5), now)).toThrow(
      'endAt must be after startAt',
    );
    expect(() => checkWindow(at(2), at(2 + 7 * 24 + 1), now)).toThrow(
      'at most 7 days',
    );
  });
});

describe('peakUnits', () => {
  it('is 0 with no reservations', () => expect(peakUnits([])).toBe(0));

  it('adds overlapping windows and not the ones that only touch', () => {
    const w = (from: number, to: number, quantity: number) => ({
      startAt: at(from),
      endAt: at(to),
      quantity,
    });
    // 2 units 0-4h and 1 unit 2-6h overlap (3 at 2h); 4 units 6-8h only touch the second one
    expect(peakUnits([w(0, 4, 2), w(2, 6, 1), w(6, 8, 4)])).toBe(4);
    expect(peakUnits([w(0, 4, 2), w(2, 6, 1)])).toBe(3);
  });
});
