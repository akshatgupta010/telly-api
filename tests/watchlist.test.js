import { afterAll, beforeAll, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.ts';
import db from '../db/knex.js';
import { processNextImport } from '../src/imports/processor.ts';
import { randomUUID } from 'node:crypto';

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const watchlist = '/api/v1/me/watchlist';
const imports = '/api/v1/admin/imports';
const shows = '/api/v1/shows';
const adminEmail = `admin-${randomUUID()}@example.com`;
const password = 'local integration-test password';
let adminToken;
let aliceToken;
let bobToken;

async function account(email, admin = false) {
  const credentials = { email, password };
  const registered = await request(app).post('/api/v1/auth/register').send(credentials);
  expect(registered.status).toBe(201);
  expect(registered.body).toEqual({ id: expect.any(Number), email, is_admin: false });
  if (admin) await db('users').where({ email }).update({ is_admin: true });
  const session = await request(app).post('/api/v1/auth/login').send(credentials);
  expect(session.status).toBe(200);
  expect(session.body.token).toMatch(/^[\w-]{43}$/);
  return session.body.token;
}

beforeAll(async () => {
  await db.migrate.latest();
  await db.seed.run();
  adminToken = await account(adminEmail, true);
  aliceToken = await account(`alice-${randomUUID()}@example.com`);
  bobToken = await account(`bob-${randomUUID()}@example.com`);
});

afterAll(async () => { await db.destroy(); });

it('requires an admin for catalog writes and imports', async () => {
  expect((await request(app).post(shows).send({})).status).toBe(401);
  expect((await request(app).post(shows).set(auth(aliceToken)).send({})).status).toBe(403);
  expect((await request(app).post(imports).set(auth(aliceToken))).status).toBe(403);
});

it('keeps watchlists private and stores one item when updates overlap', async () => {
  expect((await request(app).get(watchlist)).status).toBe(401);
  const writes = await Promise.all(['planned', 'watching'].map((status) => request(app)
    .put(`${watchlist}/1`).set(auth(aliceToken)).send({ status })));
  expect(writes.map(({ status }) => status)).toEqual([200, 200]);
  expect((await request(app).get(watchlist).set(auth(aliceToken))).body).toHaveLength(1);
  expect((await request(app).get(watchlist).set(auth(bobToken))).body).toEqual([]);
  expect((await request(app).delete(`${watchlist}/1`).set(auth(bobToken))).status).toBe(404);

  const bobSave = await request(app).put(`${watchlist}/1`).set(auth(bobToken)).send({ status: 'completed' });
  expect(bobSave.body).toMatchObject({ show_id: 1, status: 'completed' });
  expect((await request(app).get(`${watchlist}?status=completed`).set(auth(aliceToken))).body).toEqual([]);
  expect((await request(app).get(`${watchlist}?status=completed`).set(auth(bobToken))).body).toHaveLength(1);
  expect((await request(app).put(`${watchlist}/99999`).set(auth(bobToken)).send({ status: 'completed' })).status).toBe(404);
  expect((await request(app).delete(`${watchlist}/1`).set(auth(aliceToken))).status).toBe(204);
  expect((await request(app).get(watchlist).set(auth(bobToken))).body).toHaveLength(1);
});

it('rejects bad credentials, expired sessions, and logged-out sessions', async () => {
  const login = (candidate) => request(app).post('/api/v1/auth/login').send({ email: adminEmail, password: candidate });
  expect((await login('incorrect password')).status).toBe(401);
  const expired = (await login(password)).body.token;
  const session = await db('sessions').where('user_id', db('users').select('id').where({ email: adminEmail }))
    .orderBy('expires_at', 'desc').first();
  await db('sessions').where({ token_hash: session.token_hash }).update({ expires_at: new Date(0) });
  expect((await request(app).get(watchlist).set(auth(expired))).status).toBe(401);

  const token = (await login(password)).body.token;
  expect((await request(app).post('/api/v1/auth/logout').set(auth(token))).status).toBe(204);
  expect((await request(app).get(watchlist).set(auth(token))).status).toBe(401);
});

it('claims a job once, reports failed rows, and avoids duplicates on a second import', async () => {
  const csv = 'name,channel,genre,rating,explicit\n"Better, Together",NBC,Comedy,4,false\nInvalid Row,HBO,Drama,8,false';
  const enqueue = () => request(app).post(imports).set(auth(adminToken)).type('text/csv').send(csv);
  const job = await enqueue();
  expect(job.status).toBe(202);
  expect(job.body.status).toBe('queued');
  expect((await Promise.all([processNextImport(), processNextImport()])).sort()).toEqual([false, true]);
  const result = await request(app).get(job.headers.location).set(auth(adminToken));
  expect(result.body).toMatchObject({ status: 'completed', inserted: 1, errors: [{ row: 3 }] });

  const repeated = await enqueue();
  await processNextImport();
  const retry = await request(app).get(repeated.headers.location).set(auth(adminToken));
  expect(retry.body).toMatchObject({ status: 'completed', inserted: 0, errors: [{ row: 2 }, { row: 3 }] });
  expect(await db('shows').where({ name: 'Better, Together' })).toHaveLength(1);
});

it('serves database readiness and the OpenAPI explorer', async () => {
  expect((await request(app).get('/ready')).status).toBe(200);
  expect((await request(app).get('/docs')).text).toContain('swagger-ui-bundle.js');
  expect((await request(app).get('/docs/assets/swagger-ui.css')).status).toBe(200);
  const specification = await request(app).get('/docs/openapi.json');
  expect(specification.body.paths[watchlist].get.security).toEqual([{ bearerAuth: [] }]);
});
