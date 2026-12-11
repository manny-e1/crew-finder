import request from 'supertest';
import app from '../../src/app.js';
import { endorseUser } from '../../src/services/endorsement.services.js';
import { clearDatabase, makeUser } from '../fixtures.js';
import { findById, tables } from '../helpers/db.js';

const body = {
  note: 'I am a working cinematographer with credits on several features.',
  links: ['https://example.com/profile'],
};

beforeEach(clearDatabase);

const submit = (auth: string, payload: object = body) =>
  request(app).post('/verifications').set('Authorization', auth).send(payload);

test('submitting works and a second request gives 409', async () => {
  const { auth } = await makeUser();
  await submit(auth).expect(201);
  await submit(auth).expect(409);
  const mine = await request(app).get('/verifications/mine').set('Authorization', auth).expect(200);
  expect(mine.body.status).toBe('pending');
});

test('mine is null before any request', async () => {
  const { auth } = await makeUser();
  const res = await request(app).get('/verifications/mine').set('Authorization', auth).expect(200);
  expect(res.body).toBeNull();
});

test('validation rejects bad input', async () => {
  const { auth } = await makeUser();
  await submit(auth, { note: 'too short', links: ['https://example.com'] }).expect(400);
  await submit(auth, { note: 'x'.repeat(1001), links: ['https://example.com'] }).expect(400);
  await submit(auth, { ...body, links: [] }).expect(400);
  await submit(auth, { ...body, links: ['ftp://example.com'] }).expect(400);
  await submit(auth, { ...body, links: ['not a url'] }).expect(400);
  await submit(auth, { ...body, links: Array(6).fill('https://example.com') }).expect(400);
});

test('a user who already has a badge cannot apply', async () => {
  const { auth } = await makeUser({ verification: 'VERIFIED' });
  await submit(auth).expect(409);
});

test('admin-only endpoints refuse other users', async () => {
  const { auth } = await makeUser();
  const target = await makeUser();
  await submit(auth).expect(201);
  const list = await request(app).get('/verifications').set('Authorization', auth).expect(403);
  expect(list.status).toBe(403);
  await request(app).put(`/verifications/${target.id}/review`).set('Authorization', auth).send({}).expect(403);
  await request(app).delete(`/verifications/users/${target.id}/badge`).set('Authorization', auth).expect(403);
  await request(app).get('/verifications').expect(401);
});

test('admin lists requests with a status filter', async () => {
  const admin = await makeUser({ role: 'ADMIN' });
  const { auth } = await makeUser();
  await submit(auth).expect(201);
  const all = await request(app).get('/verifications').set('Authorization', admin.auth).expect(200);
  expect(all.body).toHaveLength(1);
  expect(all.body[0].user.fullName).toBeTruthy();
  await request(app).get('/verifications?status=approved').set('Authorization', admin.auth).expect(200, []);
});

test('approval sets verification and shows in GET /users/:id', async () => {
  const admin = await makeUser({ role: 'ADMIN' });
  const applicant = await makeUser();
  const created = await submit(applicant.auth).expect(201);
  await request(app)
    .put(`/verifications/${created.body._id}/review`)
    .set('Authorization', admin.auth)
    .send({ decision: 'approved', badge: 'VERIFIED', adminNote: 'Credits checked' })
    .expect(200);
  const res = await request(app).get(`/users/${applicant.id}`).set('Authorization', applicant.auth).expect(200);
  expect(res.body.verification).toBe('VERIFIED');
});

test('approval needs a grantable badge and reviewing twice gives 409', async () => {
  const admin = await makeUser({ role: 'ADMIN' });
  const applicant = await makeUser();
  const created = await submit(applicant.auth).expect(201);
  const url = `/verifications/${created.body._id}/review`;
  await request(app).put(url).set('Authorization', admin.auth).send({ decision: 'approved', adminNote: 'Credits checked' }).expect(400);
  await request(app).put(url).set('Authorization', admin.auth).send({ decision: 'approved', badge: 'ENDORSED', adminNote: 'Credits checked' }).expect(400);
  const ok = { decision: 'approved', badge: 'FAMOUS', adminNote: 'Credits checked' };
  await request(app).put(url).set('Authorization', admin.auth).send(ok).expect(200);
  await request(app).put(url).set('Authorization', admin.auth).send(ok).expect(409);
});

test('rejection allows a new request and leaves no badge', async () => {
  const admin = await makeUser({ role: 'ADMIN' });
  const applicant = await makeUser();
  const created = await submit(applicant.auth).expect(201);
  await request(app)
    .put(`/verifications/${created.body._id}/review`)
    .set('Authorization', admin.auth)
    .send({ decision: 'rejected', adminNote: 'Links do not show credits' })
    .expect(200);
  expect((await findById(tables.users, applicant.id))!.verification).toBeNull();
  await submit(applicant.auth).expect(201);
});

test('revoking clears the badge', async () => {
  const admin = await makeUser({ role: 'ADMIN' });
  const applicant = await makeUser({ verification: 'VERIFIED' });
  await request(app).delete(`/verifications/users/${applicant.id}/badge`).set('Authorization', admin.auth).expect(200);
  expect((await findById(tables.users, applicant.id))!.verification).toBeNull();
});

test('an endorsement does not overwrite VERIFIED or FAMOUS', async () => {
  const famous = await Promise.all(
    Array.from({ length: 6 }, () => makeUser({ role: 'PRO_DIRECTOR', talent: 'DIRECTOR', verification: 'FAMOUS' }))
  );
  const verified = await makeUser({ verification: 'VERIFIED' });
  const peer = await makeUser({ verification: 'FAMOUS' });
  const plain = await makeUser();
  for (const f of famous) {
    await endorseUser(f.id, verified.id);
    await endorseUser(f.id, peer.id);
    await endorseUser(f.id, plain.id);
  }
  expect((await findById(tables.users, verified.id))!.verification).toBe('VERIFIED');
  expect((await findById(tables.users, peer.id))!.verification).toBe('FAMOUS');
  expect((await findById(tables.users, plain.id))!.verification).toBe('ENDORSED');
});
