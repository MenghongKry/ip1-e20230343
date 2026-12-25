import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MISSING, startApp } from './helpers.js';

// Real HTTP requests to the app, like curl or the Vue app would send,
// against the loanlylab_test database (reset to the seed before every test).
describe('Equipment API (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  beforeEach(async () => ({ app, http } = await startApp()));
  afterEach(() => app.close());

  const newItem = {
    labId: 3,
    name: 'Gimbal',
    category: 'Camera',
    totalUnits: 2,
  };

  it('GET /equipment returns the catalogue sorted by name, archived hidden, with filters', async () => {
    const res = await http
      .get('/equipment')
      .expect(200)
      .expect('Content-Type', /json/);
    expect(res.body).toHaveLength(15);
    expect(res.body[0].name).toBe('Arduino Uno Starter Kit');
    expect((await http.get('/equipment?labId=3')).body).toHaveLength(4);
    expect((await http.get('/equipment?category=tools')).body).toHaveLength(3);
    expect((await http.get('/equipment?search=CISCO')).body).toHaveLength(2);
    const archived = await http.get('/equipment?status=ARCHIVED').expect(200);
    expect(archived.body.map((e: { name: string }) => e.name)).toEqual([
      'Wi-Fi Access Point',
    ]);
  });

  it('bad query values are 400', async () => {
    await http.get('/equipment?status=BROKEN').expect(400);
    await http.get('/equipment?labId=abc').expect(400);
    await http.get('/equipment?labId=0').expect(400);
  });

  it('GET /equipment/:id returns one item; unknown ids are 404, bad ids 400', async () => {
    const res = await http.get('/equipment/14').expect(200);
    expect(res.body.name).toBe('Tripod');
    await http.get(`/equipment/${MISSING}`).expect(404);
    await http.get('/equipment/abc').expect(400);
    await http.get('/equipment/1.5').expect(400);
    await http.get('/equipment/99999999999').expect(400); // too big for an INTEGER column
  });

  it('POST /equipment creates: 201, ACTIVE and "" description by default, and it is saved', async () => {
    const res = await http.post('/equipment').send(newItem).expect(201);
    expect(res.body).toMatchObject({
      status: 'ACTIVE',
      description: '',
      name: 'Gimbal',
    });
    // The seed has 16 items and leaves the id sequence in step, so the next id is 17.
    expect(res.body.id).toBe(17);
    await http.get(`/equipment/${res.body.id}`).expect(200);
  });

  it('POST /equipment refuses invalid bodies, unknown fields and unknown labs with 400', async () => {
    const res = await http
      .post('/equipment')
      .send({ ...newItem, name: ' ', totalUnits: 0 })
      .expect(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        'name must be longer than or equal to 2 characters',
        'totalUnits must not be less than 1',
      ]),
    );
    await http
      .post('/equipment')
      .send({ ...newItem, totalUnits: 2.5 })
      .expect(400);
    await http
      .post('/equipment')
      .send({ ...newItem, labId: '3' }) // a string, not a number
      .expect(400);
    await http
      .post('/equipment')
      .send({ ...newItem, id: MISSING })
      .expect(400);
    const lab = await http
      .post('/equipment')
      .send({ ...newItem, labId: MISSING })
      .expect(400);
    expect(lab.body.message).toContain('does not exist');
  });

  it('PATCH /equipment/:id updates only the fields sent; 400 and 404 otherwise', async () => {
    const res = await http
      .patch(`/equipment/6`)
      .send({ status: 'ACTIVE' })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'ACTIVE',
      name: 'Soldering Station',
    });
    await http.patch(`/equipment/6`).send({ totalUnits: 101 }).expect(400);
    await http
      .patch(`/equipment/${MISSING}`)
      .send({ status: 'ACTIVE' })
      .expect(404);
  });

  it('PATCH totalUnits below the units already reserved is 409', async () => {
    // seed: 2 Raspberry Pi kits are CHECKED_OUT right now
    await http.patch(`/equipment/4`).send({ totalUnits: 1 }).expect(409);
    await http.patch(`/equipment/4`).send({ totalUnits: 2 }).expect(200);
  });

  it('DELETE /equipment/:id is 204 then 404; 409 when it has reservations', async () => {
    await http.delete(`/equipment/16`).expect(204).expect('');
    await http.get(`/equipment/16`).expect(404);
    await http.delete(`/equipment/16`).expect(404);
    await http.delete(`/equipment/14`).expect(409);
  });

  it('GET /equipment/:id/availability counts APPROVED and CHECKED_OUT overlaps only', async () => {
    const now = Date.now();
    const iso = (h: number) => new Date(now + h * 3_600_000).toISOString();
    const pi = await http
      .get(`/equipment/4/availability?startAt=${iso(1)}&endAt=${iso(2)}`)
      .expect(200);
    expect(pi.body).toMatchObject({
      totalUnits: 6,
      unitsInUse: 2,
      freeUnits: 4,
    });
    const later = await http.get(
      `/equipment/4/availability?startAt=${iso(30)}&endAt=${iso(31)}`,
    );
    expect(later.body.unitsInUse).toBe(0);
    const soldering = await http.get(
      `/equipment/6/availability?startAt=${iso(1)}&endAt=${iso(2)}`,
    );
    expect(soldering.body.freeUnits).toBe(0); // MAINTENANCE
    await http
      .get(`/equipment/4/availability?startAt=${iso(2)}&endAt=${iso(1)}`)
      .expect(400);
    await http
      .get(`/equipment/4/availability?startAt=tomorrow&endAt=${iso(1)}`)
      .expect(400);
  });

  it('data survives a server restart (the in-memory version lost it)', async () => {
    const res = await http.post('/equipment').send(newItem).expect(201);
    await app.close();
    ({ app, http } = await startApp(false));
    await http.get(`/equipment/${res.body.id}`).expect(200);
  });
});
