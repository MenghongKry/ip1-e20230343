// Seed data for LoanlyLab: the same users, labs, equipment and reservations as
// frontend/mock/seed.mjs (M1), now in PostgreSQL. Used by `npx prisma db seed`
// and by the e2e tests (reset before every test).
import bcrypt from 'bcryptjs';
import type { PrismaClient } from '../src/generated/prisma/client.js';

// Ids are numbers that PostgreSQL gives out (1, 2, 3…). The TRUNCATE below restarts
// them at 1, and rows are inserted in the order of the lists, so the ids are always the
// same: users 1-5, labs 1-3, equipment 1-16, reservations 1-8 (same numbers as the M1
// mock). requests.http and the tests use these numbers.
// No explicit ids are inserted, so the id sequences stay in step and the next
// POST gets the next free number (an explicit id would not move the sequence).

const HOUR = 3_600_000;

export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  // Delete everything (children first is not needed with CASCADE) and restart
  // every id sequence at 1.
  await prisma.$executeRawUnsafe(
    'TRUNCATE "ReservationItem", "Reservation", "Equipment", "Lab", "User" RESTART IDENTITY CASCADE',
  );

  // Demo password for every account: password123 (bcrypt, cost 10).
  const passwordHash = await bcrypt.hash('password123', 10);
  await prisma.user.createMany({
    data: [
      ['hong@student.itc.edu.kh', 'Kry Menghong', 'e20230343', 'STUDENT'],
      ['malis@student.itc.edu.kh', 'Chan Malis', 'e20210002', 'STUDENT'],
      ['new@student.itc.edu.kh', 'Keo Vibol', 'e20210003', 'STUDENT'],
      ['hong.staff@itc.edu.kh', 'Mr. Hong', null, 'STAFF'],
      ['hong.admin@itc.edu.kh', 'Mr. Admin', null, 'ADMIN'],
    ].map(([email, name, studentId, role]) => ({
      email: email!,
      name: name!,
      studentId,
      role: role as 'STUDENT' | 'STAFF' | 'ADMIN',
      passwordHash,
    })),
  });

  await prisma.lab.createMany({
    data: [
      ['Electronics Lab', 'Building F', 'F-201'],
      ['Networking Lab', 'Building I', 'I-305'],
      ['Media Lab', 'Building E', 'E-104'],
    ].map(([name, building, room]) => ({
      name,
      building,
      room,
    })),
  });

  const equipment: [
    number,
    string,
    string,
    string,
    number,
    'ACTIVE' | 'MAINTENANCE' | 'ARCHIVED',
  ][] = [
    [
      1,
      'Digital Oscilloscope 100 MHz',
      'Measurement',
      'Two-channel scope with probes and USB export.',
      4,
      'ACTIVE',
    ],
    [
      1,
      'Digital Multimeter',
      'Measurement',
      'Auto-ranging multimeter with test leads.',
      10,
      'ACTIVE',
    ],
    [
      1,
      'Arduino Uno Starter Kit',
      'Microcontroller',
      'Arduino Uno, breadboard, jumper wires, sensors and LEDs.',
      12,
      'ACTIVE',
    ],
    [
      1,
      'Raspberry Pi 5 Kit',
      'Microcontroller',
      'Raspberry Pi 5 (8 GB), case, power supply and 64 GB microSD.',
      6,
      'ACTIVE',
    ],
    [
      1,
      'DC Power Supply 30 V / 5 A',
      'Power',
      'Adjustable bench power supply.',
      5,
      'ACTIVE',
    ],
    [
      1,
      'Soldering Station',
      'Tools',
      'Temperature-controlled soldering station with stand.',
      8,
      'MAINTENANCE',
    ],
    [
      1,
      'Function Generator',
      'Measurement',
      'Sine, square and triangle waves up to 20 MHz.',
      3,
      'ACTIVE',
    ],
    [
      2,
      'Cisco Catalyst Switch',
      'Networking',
      '24-port managed switch for lab topologies.',
      4,
      'ACTIVE',
    ],
    [
      2,
      'Cisco ISR Router',
      'Networking',
      'Router for routing and NAT labs.',
      4,
      'ACTIVE',
    ],
    [
      2,
      'Network Cable Tester',
      'Tools',
      'RJ45 and RJ11 cable tester.',
      6,
      'ACTIVE',
    ],
    [
      2,
      'Crimping Tool Kit',
      'Tools',
      'Crimper, stripper and RJ45 connectors.',
      10,
      'ACTIVE',
    ],
    [
      2,
      'Wi-Fi Access Point',
      'Networking',
      'Dual-band access point with PoE injector.',
      3,
      'ARCHIVED',
    ],
    [
      3,
      'Mirrorless Camera',
      'Camera',
      '24 MP mirrorless camera with 18-55 mm lens.',
      3,
      'ACTIVE',
    ],
    [3, 'Tripod', 'Camera', 'Aluminium tripod with fluid head.', 6, 'ACTIVE'],
    [
      3,
      'Wireless Microphone Set',
      'Audio',
      'Two lavalier microphones with receiver.',
      4,
      'ACTIVE',
    ],
    [
      3,
      'LED Light Panel',
      'Lighting',
      'Bi-colour LED panel with stand.',
      4,
      'ACTIVE',
    ],
  ];
  await prisma.equipment.createMany({
    data: equipment.map(
      ([labId, name, category, description, totalUnits, status]) => ({
        labId,
        name,
        category,
        description,
        totalUnits,
        status,
      }),
    ),
  });

  // Reservations, with dates relative to now (rounded to the hour) so the demo always
  // has upcoming, current and overdue ones. Nested create: the reservation and its
  // items are written together in one statement batch.
  const base = Math.floor(Date.now() / HOUR) * HOUR;
  const at = (hours: number) => new Date(base + hours * HOUR);
  const reservations: {
    student: number;
    from: number;
    to: number;
    status:
      | 'PENDING'
      | 'APPROVED'
      | 'REJECTED'
      | 'CANCELLED'
      | 'CHECKED_OUT'
      | 'RETURNED';
    items: [number, number][];
    purpose: string;
    extra?: object;
  }[] = [
    {
      student: 1,
      from: 26,
      to: 30,
      status: 'PENDING',
      items: [
        [1, 2],
        [7, 1],
      ],
      purpose: 'Signals and Systems lab 3: measuring RC circuit response.',
    },
    {
      student: 2,
      from: 50,
      to: 74,
      status: 'PENDING',
      items: [[3, 4]],
      purpose: 'Group IoT project prototype for the embedded systems course.',
    },
    {
      student: 2,
      from: 4,
      to: 8,
      status: 'APPROVED',
      items: [
        [13, 1],
        [14, 1],
      ],
      purpose: 'Recording an interview for the media club video.',
    },
    {
      student: 2,
      from: -6,
      to: 20,
      status: 'CHECKED_OUT',
      items: [[4, 2]],
      purpose: 'Final year project: edge camera with Raspberry Pi.',
      extra: { pickedUpAt: at(-6) },
    },
    {
      student: 1,
      from: -30,
      to: -3,
      status: 'CHECKED_OUT',
      items: [
        [8, 2],
        [9, 1],
      ],
      purpose: 'Practising VLAN configuration for the networking exam.',
      extra: { pickedUpAt: at(-30) },
    },
    {
      student: 2,
      from: -72,
      to: -48,
      status: 'RETURNED',
      items: [[2, 3]],
      purpose: 'Circuit analysis homework measurements.',
      extra: {
        pickedUpAt: at(-72),
        returnedAt: at(-49),
        returnCondition: 'OK',
      },
    },
    {
      student: 1,
      from: -120,
      to: -100,
      status: 'REJECTED',
      items: [[6, 1]],
      purpose: 'Soldering a small amplifier board.',
      extra: {
        rejectReason: 'Soldering stations are under maintenance this week.',
      },
    },
    {
      student: 2,
      from: 100,
      to: 110,
      status: 'CANCELLED',
      items: [[15, 2]],
      purpose: 'Podcast recording for English class.',
    },
  ];
  for (const [i, r] of reservations.entries()) {
    await prisma.reservation.create({
      data: {
        studentId: r.student,
        startAt: at(r.from),
        endAt: at(r.to),
        status: r.status,
        purpose: r.purpose,
        createdAt: at(Math.min(r.from, 0) - 48 + i / 60),
        ...r.extra,
        items: {
          create: r.items.map(([equipmentId, quantity]) => ({
            equipmentId,
            quantity,
          })),
        },
      },
    });
  }
}
