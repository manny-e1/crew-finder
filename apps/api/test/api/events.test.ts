import request from 'supertest';
import app from '../../src/app.js';
import { on } from '../../src/events.js';
import AuditionPostModel from '../../src/models/auditionPost.mongoose.js';
import { auditionBody, clearDatabase, makeUser } from '../fixtures.js';

type Payload = { auditionPostId: string; authorId: string };

let shouldThrow = false;
const received: Payload[] = [];

on('auditionPost.created', async (payload) => {
  if (shouldThrow) throw new Error('listener failed');
  await new Promise((resolve) => setTimeout(resolve, 20));
  received.push(payload);
});

beforeEach(async () => {
  await clearDatabase();
  shouldThrow = false;
  received.length = 0;
});

test('creating a post waits for its listeners', async () => {
  const { auth, id } = await makeUser({ role: 'PRO_DIRECTOR', talent: 'DIRECTOR' });
  const res = await request(app).post('/auditionposts').set('Authorization', auth).send(auditionBody).expect(201);
  expect(received).toEqual([{ auditionPostId: res.body._id, authorId: id }]);
});

test('a failing listener does not fail the request', async () => {
  shouldThrow = true;
  const { auth } = await makeUser({ role: 'PRO_DIRECTOR', talent: 'DIRECTOR' });
  const originalError = console.error;
  const logged: unknown[] = [];
  console.error = (...args: unknown[]) => {
    logged.push(args);
  };
  try {
    await request(app).post('/auditionposts').set('Authorization', auth).send(auditionBody).expect(201);
  } finally {
    console.error = originalError;
  }
  expect(logged).toHaveLength(1);
  expect(await AuditionPostModel.countDocuments()).toBe(1);
});
