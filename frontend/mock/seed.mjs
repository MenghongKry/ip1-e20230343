// Builds mock/db.json for json-server. Dates are relative to "now" so that the
// demo always has upcoming, current and overdue reservations.
//   node mock/seed.mjs             -> overwrite db.json with fresh seed data
//   node mock/seed.mjs --if-missing -> only create db.json if it does not exist
import { existsSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const target = fileURLToPath(new URL('./db.json', import.meta.url))
if (process.argv.includes('--if-missing') && existsSync(target)) process.exit(0)

const HOUR = 3_600_000
const now = Date.now()
// Round to the hour so the seed looks like real bookings.
const base = Math.floor(now / HOUR) * HOUR
const at = (hours) => new Date(base + hours * HOUR).toISOString()

// Mock only: plain-text passwords. The NestJS backend will store bcrypt hashes.
const users = [
  { id: '1', email: 'hong@student.itc.edu.kh', password: 'password123', name: 'Kry Menghong', studentId: 'e20230343', role: 'STUDENT', isActive: true },
  { id: '2', email: 'malis@student.itc.edu.kh', password: 'password123', name: 'Chan Malis', studentId: 'e20210002', role: 'STUDENT', isActive: true },
  { id: '3', email: 'new@student.itc.edu.kh', password: 'password123', name: 'Keo Vibol', studentId: 'e20210003', role: 'STUDENT', isActive: true },
  { id: '4', email: 'hong.staff@itc.edu.kh', password: 'password123', name: 'Mr. Hong', studentId: null, role: 'STAFF', isActive: true },
  { id: '5', email: 'hong.admin@itc.edu.kh', password: 'password123', name: 'Mr. Admin', studentId: null, role: 'ADMIN', isActive: true },
]

const labs = [
  { id: '1', name: 'Electronics Lab', building: 'Building F', room: 'F-201' },
  { id: '2', name: 'Networking Lab', building: 'Building I', room: 'I-305' },
  { id: '3', name: 'Media Lab', building: 'Building E', room: 'E-104' },
]

const equipment = [
  ['1', 'Digital Oscilloscope 100 MHz', 'Measurement', 'Two-channel scope with probes and USB export.', 4, 'ACTIVE'],
  ['1', 'Digital Multimeter', 'Measurement', 'Auto-ranging multimeter with test leads.', 10, 'ACTIVE'],
  ['1', 'Arduino Uno Starter Kit', 'Microcontroller', 'Arduino Uno, breadboard, jumper wires, sensors and LEDs.', 12, 'ACTIVE'],
  ['1', 'Raspberry Pi 5 Kit', 'Microcontroller', 'Raspberry Pi 5 (8 GB), case, power supply and 64 GB microSD.', 6, 'ACTIVE'],
  ['1', 'DC Power Supply 30 V / 5 A', 'Power', 'Adjustable bench power supply.', 5, 'ACTIVE'],
  ['1', 'Soldering Station', 'Tools', 'Temperature-controlled soldering station with stand.', 8, 'MAINTENANCE'],
  ['1', 'Function Generator', 'Measurement', 'Sine, square and triangle waves up to 20 MHz.', 3, 'ACTIVE'],
  ['2', 'Cisco Catalyst Switch', 'Networking', '24-port managed switch for lab topologies.', 4, 'ACTIVE'],
  ['2', 'Cisco ISR Router', 'Networking', 'Router for routing and NAT labs.', 4, 'ACTIVE'],
  ['2', 'Network Cable Tester', 'Tools', 'RJ45 and RJ11 cable tester.', 6, 'ACTIVE'],
  ['2', 'Crimping Tool Kit', 'Tools', 'Crimper, stripper and RJ45 connectors.', 10, 'ACTIVE'],
  ['2', 'Wi-Fi Access Point', 'Networking', 'Dual-band access point with PoE injector.', 3, 'ARCHIVED'],
  ['3', 'Mirrorless Camera', 'Camera', '24 MP mirrorless camera with 18-55 mm lens.', 3, 'ACTIVE'],
  ['3', 'Tripod', 'Camera', 'Aluminium tripod with fluid head.', 6, 'ACTIVE'],
  ['3', 'Wireless Microphone Set', 'Audio', 'Two lavalier microphones with receiver.', 4, 'ACTIVE'],
  ['3', 'LED Light Panel', 'Lighting', 'Bi-colour LED panel with stand.', 4, 'ACTIVE'],
].map(([labId, name, category, description, totalUnits, status], i) => ({
  id: String(i + 1), labId, name, category, description, totalUnits, status,
}))

let nextId = 1
const reservation = (studentId, startH, endH, status, items, purpose, extra = {}) => ({
  id: String(nextId++),
  studentId,
  startAt: at(startH),
  endAt: at(endH),
  purpose,
  status,
  rejectReason: null,
  items: items.map(([equipmentId, quantity]) => ({ equipmentId, quantity })),
  createdAt: at(Math.min(startH, 0) - 48),
  ...extra,
})

const reservations = [
  reservation('1', 26, 30, 'PENDING', [['1', 2], ['7', 1]], 'Signals and Systems lab 3: measuring RC circuit response.'),
  reservation('2', 50, 74, 'PENDING', [['3', 4]], 'Group IoT project prototype for the embedded systems course.'),
  reservation('2', 4, 8, 'APPROVED', [['13', 1], ['14', 1]], 'Recording an interview for the media club video.'),
  reservation('2', -6, 20, 'CHECKED_OUT', [['4', 2]], 'Final year project: edge camera with Raspberry Pi.', { pickedUpAt: at(-6) }),
  reservation('1', -30, -3, 'CHECKED_OUT', [['8', 2], ['9', 1]], 'Practising VLAN configuration for the networking exam.', { pickedUpAt: at(-30) }),
  reservation('2', -72, -48, 'RETURNED', [['2', 3]], 'Circuit analysis homework measurements.', { pickedUpAt: at(-72), returnedAt: at(-49), returnCondition: 'OK' }),
  reservation('1', -120, -100, 'REJECTED', [['6', 1]], 'Soldering a small amplifier board.', { rejectReason: 'Soldering stations are under maintenance this week.' }),
  reservation('2', 100, 110, 'CANCELLED', [['15', 2]], 'Podcast recording for English class.'),
]

writeFileSync(target, JSON.stringify({ users, labs, equipment, reservations }, null, 2) + '\n')
console.log(`Wrote ${target}`)
