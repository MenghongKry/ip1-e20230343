import { Prisma } from '../generated/prisma/client.js';

// P2002 = a @unique constraint failed (e.g. two labs with the same name).
// Checking with findFirst before inserting is not enough: two requests can both pass
// the check, so we let PostgreSQL refuse the second one and turn that into a 409.
export const isUniqueViolation = (e: unknown): boolean =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
