import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.ts';
import db from '../db/knex.js';
import { openSession } from '../src/models/accounts.model.ts';

let adminToken;
const asAdmin = (req) => req.set('Authorization', `Bearer ${adminToken}`);

beforeAll(async () => {
  await db.migrate.latest();
  const [admin] = await db('users').insert({ email: 'catalog-admin@example.com', password_hash: 'test-fixture', is_admin: true })
    .onConflict('email').merge({ is_admin: true }).returning('id');
  ({ token: adminToken } = await openSession(admin.id));
});

beforeEach(async () => {
  await db.seed.run();
});

afterAll(async () => {
  await db.destroy();
});

describe('GET /api/v1/shows', () => {
  it('returns all shows', async () => {
    const res = await request(app).get('/api/v1/shows');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
    expect(res.body[0]).toMatchObject({
      name: 'Suits', channel: 'USA Network', genre: 'Drama', rating: 3, explicit: false,
    });
  });

  it('filters by genre and links to the next page', async () => {
    const first = await request(app).get('/api/v1/shows?genre=Drama&limit=1');
    expect(first.status).toBe(200);
    expect(first.body.map((show) => show.id)).toEqual([1]);
    expect(first.links.next).toBe('/api/v1/shows?limit=1&after=1&genre=Drama');

    const next = await request(app).get(first.links.next);
    expect(next.status).toBe(200);
    expect(next.body.map((show) => show.id)).toEqual([4]);
    expect(next.headers.link).toBeUndefined();
  });

  it.each(['limit=101', 'limit=1&limit=2', 'after=2147483648', 'genre='])(
    'rejects invalid list parameters (%s)',
    async (query) => {
      const res = await request(app).get(`/api/v1/shows?${query}`);
      expect(res.status).toBe(400);
    },
  );
});

describe('GET /api/v1/shows/:id', () => {
  it('returns a single show', async () => {
    const res = await request(app).get('/api/v1/shows/1');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, name: 'Suits' });
  });

  it('returns 404 for a missing show', async () => {
    const res = await request(app).get('/api/v1/shows/999');
    expect(res.status).toBe(404);
  });

  it('returns 400 for a non-numeric id', async () => {
    const res = await request(app).get('/api/v1/shows/abc');
    expect(res.status).toBe(400);
  });

  it.each(['0x1', '2147483648'])('rejects invalid decimal IDs (%s)', async (id) => {
    const res = await request(app).get(`/api/v1/shows/${id}`);
    expect(res.status).toBe(400);
  });
});

describe('POST /api/v1/shows', () => {
  const newShow = { name: 'Family Guy', channel: 'Fox', genre: 'Comedy', rating: 4, explicit: true };

  it('adds a show', async () => {
    const res = await asAdmin(request(app).post('/api/v1/shows')).send(newShow);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(newShow);
    expect(res.body.id).toBeDefined();
  });

  it('returns 422 when required fields are missing', async () => {
    const res = await asAdmin(request(app).post('/api/v1/shows')).send({ name: 'Incomplete' });
    expect(res.status).toBe(422);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it('returns 409 for a duplicate name', async () => {
    const res = await asAdmin(request(app).post('/api/v1/shows')).send({ ...newShow, name: 'Suits' });
    expect(res.status).toBe(409);
  });

  it.each(['name', 'channel', 'genre'])('rejects oversized %s values', async (field) => {
    const res = await asAdmin(request(app).post('/api/v1/shows')).send({ ...newShow, [field]: 'a'.repeat(256) });
    expect(res.status).toBe(422);
    expect(res.body.details).toContainEqual(expect.objectContaining({ path: field }));
  });
});

describe('PUT /api/v1/shows/:id', () => {
  it('updates a show', async () => {
    const res = await asAdmin(request(app).put('/api/v1/shows/1')).send({ rating: 4, explicit: true });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, name: 'Suits', rating: 4, explicit: true });
  });

  it('rejects updates that include the id', async () => {
    const res = await asAdmin(request(app).put('/api/v1/shows/1')).send({ id: 20, rating: 4 });
    expect(res.status).toBe(422);
  });

  it('returns 404 for a missing show', async () => {
    const res = await asAdmin(request(app).put('/api/v1/shows/999')).send({ rating: 4 });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/v1/shows/:id', () => {
  it('deletes a show and returns it', async () => {
    const res = await asAdmin(request(app).delete('/api/v1/shows/1'));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Suits' });

    const all = await request(app).get('/api/v1/shows');
    expect(all.body).toHaveLength(3);
    expect(all.body[0].name).toBe('Game of Thrones');
  });

  it('returns 404 for a missing show', async () => {
    const res = await asAdmin(request(app).delete('/api/v1/shows/999'));
    expect(res.status).toBe(404);
  });
});
