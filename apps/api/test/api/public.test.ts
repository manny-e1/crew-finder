import request from 'supertest';
import app from '../../src/app.js';
import { randomUUID } from 'crypto';
import { clearDatabase, makeAudition, makeUser } from '../fixtures.js';
import { db, tables } from '../helpers/db.js';

beforeEach(clearDatabase);

test('a public audition post is served without a token', async () => {
  const { id } = await makeUser({
    role: 'PRO_DIRECTOR',
    talent: 'DIRECTOR',
    avatar: 'https://example.com/a.jpg',
    verification: 'VERIFIED',
    phoneNumber: '+251911000000',
  });
  const post = await makeAudition(id);

  const res = await request(app).get(`/public/auditionposts/${post._id}`).expect(200);

  expect(res.headers['cache-control']).toBe('public, max-age=60');
  expect(res.body).toMatchObject({
    _id: post._id.toString(),
    title: post.title,
    talents: ['ACTOR'],
    region: 'Addis Ababa',
    isAcceptingApplication: true,
    applicationCount: 0,
    author: { _id: id, avatar: 'https://example.com/a.jpg', verification: 'VERIFIED' },
  });
  expect(Object.keys(res.body.author).sort()).toEqual(['_id', 'avatar', 'fullName', 'verification']);
  expect(JSON.stringify(res.body)).not.toMatch(/email|password|phone|birthdate/i);
});

test('a public talent profile is served without a token and hides private fields', async () => {
  const { id, user } = await makeUser({
    bio: 'Stage and screen actor.',
    phoneNumber: '+251911000000',
    links: ['https://example.com/reel'],
  });

  const res = await request(app).get(`/public/talents/${id}`).expect(200);

  expect(res.body).toMatchObject({
    _id: id,
    fullName: user.fullName,
    username: user.username,
    role: 'APPLICANT',
    talent: 'ACTOR',
    bio: 'Stage and screen actor.',
    links: ['https://example.com/reel'],
    address: { country: 'Ethiopia', region: 'Addis Ababa' },
  });
  for (const field of ['email', 'password', 'phoneNumber', 'birthdate', 'gender', 'isActive']) {
    expect(res.body).not.toHaveProperty(field);
  }
  expect(JSON.stringify(res.body)).not.toContain(user.email);
  expect(JSON.stringify(res.body)).not.toContain('+251911000000');
});

test('inactive users and admins have no public page', async () => {
  const inactive = await makeUser({ isActive: false });
  const admin = await makeUser({ role: 'ADMIN' });
  await request(app).get(`/public/talents/${inactive.id}`).expect(404);
  await request(app).get(`/public/talents/${admin.id}`).expect(404);
});

test('malformed and unknown ids give 404', async () => {
  await request(app).get('/public/talents/not-an-id').expect(404);
  await request(app).get('/public/auditionposts/not-an-id').expect(404);
  await request(app).get(`/public/auditionposts/${randomUUID()}`).expect(404);
  await request(app).get(`/public/talents/${randomUUID()}`).expect(404);
});

test('a public audition post includes its project title only when it has one', async () => {
  const { id } = await makeUser({ role: 'PRO_DIRECTOR', talent: 'DIRECTOR' });
  const [project] = await db
    .insert(tables.projects)
    .values({ owner: id, title: 'Night Train', type: 'FILM' })
    .returning();
  const inProject = await makeAudition(id, { project: project._id });
  const standalone = await makeAudition(id);

  const withProject = await request(app).get(`/public/auditionposts/${inProject._id}`).expect(200);
  expect(withProject.body.project).toEqual({ _id: project._id, title: 'Night Train' });

  const without = await request(app).get(`/public/auditionposts/${standalone._id}`).expect(200);
  expect(without.body.project).toBeUndefined();
});
