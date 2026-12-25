import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { MISSING, startApp } from './helpers.js';

const HOUR = 3_600_000;
const iso = (h: number) => new Date(Date.now() + h * HOUR).toISOString();

// Until login exists (week 10) the client says who it is with X-User-Id.
const HONG = 1; // student with 2 active reservations in the seed
const MALIS = 2; // student with 3 active reservations (the maximum)
const VIBOL = 3; // student with none
const STAFF = 4;
// Header values are always text: as(HONG) sends `X-User-Id: 1`.
const as = (id: number) => ({ 'X-User-Id': String(id) });

describe('Reservations API (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let prisma: PrismaService;

  beforeEach(async () => ({ app, http, prisma } = await startApp()));
  afterEach(() => app.close());

  const body = (items: [number, number][], from = 48, to = 52) => ({
    startAt: iso(from),
    endAt: iso(to),
    purpose: 'Lab practice for the embedded systems course.',
    items: items.map(([equipmentId, quantity]) => ({ equipmentId, quantity })),
  });
  const statusOf = async (status: string) =>
    (await prisma.reservation.findFirst({
      where: { status: status as never },
    }))!.id;

  it('a student sees only their own reservations; without a user, everything', async () => {
    expect(
      (await http.get('/reservations').set(as(HONG)).expect(200)).body,
    ).toHaveLength(3);
    expect((await http.get('/reservations').expect(200)).body).toHaveLength(8);
    expect((await http.get('/reservations?status=PENDING')).body).toHaveLength(
      2,
    );
    await http.get('/reservations?status=LOST').expect(400);
  });

  it("GET /reservations/:id: another student's reservation is 404", async () => {
    const mine = (await http.get('/reservations').set(as(HONG))).body[0];
    expect(mine.items.length).toBeGreaterThan(0);
    await http.get(`/reservations/${mine.id}`).set(as(HONG)).expect(200);
    await http.get(`/reservations/${mine.id}`).set(as(VIBOL)).expect(404);
    await http.get(`/reservations/${MISSING}`).expect(404);
  });

  it('GET /reservations/overdue lists CHECKED_OUT past endAt', async () => {
    const res = await http.get('/reservations/overdue').expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].studentId).toBe(HONG);
  });

  it('POST /reservations creates a PENDING reservation with its items (201)', async () => {
    const res = await http
      .post('/reservations')
      .set(as(VIBOL))
      .send(
        body([
          [3, 2],
          [5, 1],
        ]),
      )
      .expect(201);
    expect(res.body).toMatchObject({ status: 'PENDING', studentId: VIBOL });
    expect(res.body.items).toHaveLength(2);
  });

  it('POST /reservations: 401 without a (known) user, 403 for staff, 400 for bad windows and items', async () => {
    await http
      .post('/reservations')
      .send(body([[3, 1]]))
      .expect(401);
    await http
      .post('/reservations')
      .set(as(MISSING)) // a user id that does not exist
      .send(body([[3, 1]]))
      .expect(401);
    await http
      .post('/reservations')
      .set('X-User-Id', 'abc') // not an id at all
      .send(body([[3, 1]]))
      .expect(400);
    await http
      .post('/reservations')
      .set(as(STAFF))
      .send(body([[3, 1]]))
      .expect(403);
    const asVibol = () => http.post('/reservations').set(as(VIBOL));
    await asVibol()
      .send(body([[3, 1]], 0.5, 3))
      .expect(400); // starts in less than 1 hour
    await asVibol()
      .send(body([[3, 1]], 5, 4))
      .expect(400); // ends before it starts
    await asVibol()
      .send(body([[3, 1]], 5, 5 + 8 * 24))
      .expect(400); // longer than 7 days
    await asVibol()
      .send(
        body([
          [3, 1],
          [3, 2],
        ]),
      )
      .expect(400); // same item twice
    await asVibol()
      .send(body([[3, 6]]))
      .expect(400); // quantity above 5
    await asVibol()
      .send(body([[6, 1]]))
      .expect(400); // MAINTENANCE
    await asVibol()
      .send({ ...body([[3, 1]]), items: [] })
      .expect(400);
  });

  it('POST /reservations: 409 when there are not enough free units, or already 3 active', async () => {
    // 3 Mirrorless Cameras; 1 is APPROVED for hours 4-8
    await http
      .post('/reservations')
      .set(as(VIBOL))
      .send(body([[13, 3]], 5, 7))
      .expect(409);
    await http
      .post('/reservations')
      .set(as(VIBOL))
      .send(body([[13, 2]], 5, 7))
      .expect(201);
    await http
      .post('/reservations')
      .set(as(MALIS))
      .send(body([[3, 1]]))
      .expect(409);
  });

  it('a student who sends 5 requests at the same moment gets exactly 3 (max active)', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        http
          .post('/reservations')
          .set(as(VIBOL))
          .send(body([[2, 1]])),
      ),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409)).toHaveLength(2);
  });

  it('approve, pickup and return follow the status rules (409 otherwise)', async () => {
    const pending = await statusOf('PENDING');
    await http.post(`/reservations/${pending}/pickup`).expect(409); // not APPROVED yet
    const approved = await http
      .post(`/reservations/${pending}/approve`)
      .expect(200);
    expect(approved.body.status).toBe('APPROVED');
    await http.post(`/reservations/${pending}/approve`).expect(409);
    await http.post(`/reservations/${pending}/pickup`).expect(409); // starts in 26 hours: too early

    const soon = await statusOf('APPROVED'); // starts in 4 hours... move it to 20 minutes from now
    await prisma.reservation.update({
      where: { id: soon },
      data: { startAt: new Date(Date.now() + 20 * 60_000) },
    });
    const out = await http.post(`/reservations/${soon}/pickup`).expect(200);
    expect(out.body.status).toBe('CHECKED_OUT');
    expect(out.body.pickedUpAt).toBeTruthy();
    await http.post(`/reservations/${MISSING}/approve`).expect(404);
  });

  it('approving two overlapping requests for the last units at the same moment: only one wins', async () => {
    // 3 Function Generators (#7): two students ask for 2 each, same window
    const a = await http
      .post('/reservations')
      .set(as(VIBOL))
      .send(body([[7, 2]], 60, 62))
      .expect(201);
    const b = await http
      .post('/reservations')
      .set(as(HONG))
      .send(body([[7, 2]], 61, 63))
      .expect(201);
    const results = await Promise.all([
      http.post(`/reservations/${a.body.id}/approve`),
      http.post(`/reservations/${b.body.id}/approve`),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it('reject needs a reason (400) and only works on PENDING (409)', async () => {
    const pending = await statusOf('PENDING');
    await http
      .post(`/reservations/${pending}/reject`)
      .send({ rejectReason: 'no' })
      .expect(400);
    const res = await http
      .post(`/reservations/${pending}/reject`)
      .send({ rejectReason: 'Lab closed that day.' })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'REJECTED',
      rejectReason: 'Lab closed that day.',
    });
    await http
      .post(`/reservations/${pending}/reject`)
      .send({ rejectReason: 'Again please.' })
      .expect(409);
  });

  it('cancel: own PENDING or APPROVED only', async () => {
    const mine = (await http.get('/reservations?status=PENDING').set(as(HONG)))
      .body[0].id;
    await http.post(`/reservations/${mine}/cancel`).set(as(VIBOL)).expect(404);
    const res = await http
      .post(`/reservations/${mine}/cancel`)
      .set(as(HONG))
      .expect(200);
    expect(res.body.status).toBe('CANCELLED');
    await http.post(`/reservations/${mine}/cancel`).set(as(HONG)).expect(409);
  });

  it('return DAMAGED needs a note, and moves the equipment to MAINTENANCE in the same transaction', async () => {
    const out = (await http.get('/reservations/overdue')).body[0]; // Cisco switch x2 + router x1
    await http
      .post(`/reservations/${out.id}/return`)
      .send({ returnCondition: 'DAMAGED' })
      .expect(400);
    const res = await http
      .post(`/reservations/${out.id}/return`)
      .send({
        returnCondition: 'DAMAGED',
        returnNote: 'Router power port is loose.',
      })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'RETURNED',
      returnCondition: 'DAMAGED',
    });
    expect((await http.get(`/equipment/9`)).body.status).toBe('MAINTENANCE');
    await http
      .post(`/reservations/${out.id}/return`)
      .send({ returnCondition: 'OK' })
      .expect(409);
  });
});
