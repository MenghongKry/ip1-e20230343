import { BadRequestException, PipeTransform } from '@nestjs/common';

// Ids are whole numbers given out by PostgreSQL (SERIAL = 32-bit INTEGER), starting at 1.
export const MAX_ID = 2_147_483_647;

// For :id in a URL: "8" becomes the number 8. "abc", "0", "1.5" or a number too big for
// the column are a 400 before the database sees them (like ParseIntPipe, plus the range).
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = Number(value);
    if (!/^\d+$/.test(value) || id < 1 || id > MAX_ID)
      throw new BadRequestException('id must be a whole number from 1');
    return id;
  }
}
