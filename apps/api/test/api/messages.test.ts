import request from 'supertest';
import app from '../../src/app.js';
import { eq } from 'drizzle-orm';
import { db, tables } from '../helpers/db.js';
import { clearDatabase, makeConversation, makeUser } from '../fixtures.js';

beforeEach(clearDatabase);

test('sender comes from the session, not the body', async () => {
  const alice = await makeUser();
  const bob = await makeUser();
  const convo = await makeConversation(alice.id, bob.id);
  await request(app)
    .post('/messages')
    .set('Authorization', alice.auth)
    .send({ conversationId: convo._id, text: 'hi', senderId: bob.id })
    .expect(201);
  const [saved] = await db
    .select()
    .from(tables.messages)
    .where(eq(tables.messages.conversationId, convo._id));
  expect(saved.senderId).toBe(alice.id);
});

test('outsiders cannot read or post in a conversation', async () => {
  const alice = await makeUser();
  const bob = await makeUser();
  const mallory = await makeUser();
  const convo = await makeConversation(alice.id, bob.id);
  await request(app).get(`/messages/${convo._id}`).set('Authorization', mallory.auth).expect(404);
  await request(app)
    .post('/messages')
    .set('Authorization', mallory.auth)
    .send({ conversationId: convo._id, text: 'hi' })
    .expect(404);
});
