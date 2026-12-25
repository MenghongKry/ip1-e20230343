import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MISSING, startApp } from './helpers.js';

describe('Labs API (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  beforeEach(async () => ({ app, http } = await startApp()));
  afterEach(() => app.close());

  it('GET /labs is sorted by name; GET /labs/:id is 200, 404 or 400', async () => {
    const res = await http.get('/labs').expect(200);
    expect(res.body.map((l: { name: string }) => l.name)).toEqual([
      'Electronics Lab',
      'Media Lab',
      'Networking Lab',
    ]);
    await http.get('/labs/1').expect(200);
    await http.get(`/labs/${MISSING}`).expect(404);
    await http.get('/labs/abc').expect(400);
  });

  it('POST /labs creates; a duplicate name is 409; invalid is 400', async () => {
    await http
      .post('/labs')
      .send({ name: 'Robotics Lab', building: 'Building F', room: 'F-110' })
      .expect(201);
    await http
      .post('/labs')
      .send({ name: 'Media Lab', building: 'X', room: '1' })
      .expect(409);
    await http
      .post('/labs')
      .send({ name: 'R', building: '', room: '1' })
      .expect(400);
  });

  it('PATCH /labs/:id changes only the fields sent; renaming to an existing name is 409', async () => {
    const res = await http.patch(`/labs/3`).send({ room: 'E-105' }).expect(200);
    expect(res.body).toMatchObject({ name: 'Media Lab', room: 'E-105' });
    await http.patch(`/labs/3`).send({ name: 'Networking Lab' }).expect(409);
  });

  it('DELETE /labs/:id is 409 while it has equipment, 204 when empty', async () => {
    await http.delete(`/labs/1`).expect(409);
    const lab = await http
      .post('/labs')
      .send({ name: 'Empty Lab', building: 'B', room: '1' });
    await http.delete(`/labs/${lab.body.id}`).expect(204);
    await http.delete(`/labs/${lab.body.id}`).expect(404);
  });
});
