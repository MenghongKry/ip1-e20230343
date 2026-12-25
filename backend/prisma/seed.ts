// Run with: npx prisma db seed (also runs after `prisma migrate reset`)
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { resetDatabase } from './seed-data.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

await resetDatabase(prisma);
console.log(
  `Seeded ${await prisma.user.count()} users, ${await prisma.lab.count()} labs, ` +
    `${await prisma.equipment.count()} equipment, ${await prisma.reservation.count()} reservations`,
);
await prisma.$disconnect();
