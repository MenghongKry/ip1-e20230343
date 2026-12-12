import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/setup.js';

// Real HTTP requests to the app, like curl or the Vue app would send.
describe('Equipment API (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    http = request(app.getHttpServer());
  });
  afterEach(() => app.close());

  const newItem = {
    labId: '3',
    name: 'Gimbal',
    category: 'Camera',
    totalUnits: 2,
  };

  it('GET /equipment returns the catalogue as JSON, with filters', async () => {
    const res = await http
      .get('/equipment')
      .expect(200)
      .expect('Content-Type', /json/);
    expect(res.body).toHaveLength(15);
    const lab3 = await http.get('/equipment?labId=3').expect(200);
    expect(lab3.body).toHaveLength(4);
  });

  it('GET /equipment?status=BROKEN is a 400', () =>
    http.get('/equipment?status=BROKEN').expect(400));

  it('GET /equipment/:id returns one item, unknown ids are 404', async () => {
    const res = await http.get('/equipment/14').expect(200);
    expect(res.body.name).toBe('Tripod');
    await http.get('/equipment/99').expect(404);
  });

  it('POST /equipment creates: 201 with the new item', async () => {
    const res = await http.post('/equipment').send(newItem).expect(201);
    expect(res.body).toMatchObject({
      id: '17',
      status: 'ACTIVE',
      name: 'Gimbal',
    });
    await http.get('/equipment/17').expect(200);
  });

  it('POST /equipment refuses invalid bodies with 400 and field messages', async () => {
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
      .send({ ...newItem, status: 'BROKEN' })
      .expect(400);
    await http.post('/equipment').send({ name: 'Gimbal' }).expect(400); // missing fields
  });

  it('POST /equipment refuses unknown fields such as id with 400', () =>
    http
      .post('/equipment')
      .send({ ...newItem, id: '500' })
      .expect(400));

  it('PATCH /equipment/:id updates the fields sent; 400 and 404 otherwise', async () => {
    const res = await http
      .patch('/equipment/6')
      .send({ status: 'ACTIVE' })
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'ACTIVE',
      name: 'Soldering Station',
    });
    await http.patch('/equipment/6').send({ totalUnits: 101 }).expect(400);
    await http.patch('/equipment/99').send({ status: 'ACTIVE' }).expect(404);
  });

  it('DELETE /equipment/:id is 204 with no body, then 404', async () => {
    await http.delete('/equipment/16').expect(204).expect('');
    await http.get('/equipment/16').expect(404);
    await http.delete('/equipment/16').expect(404);
  });
});
