import request from 'supertest';
import app from '../../src/app.js';
import MessageModel from '../../src/models/message.mongoose.js';
import { clearDatabase, makeConversation, makeUser } from '../fixtures.js';

beforeEach(clearDatabase);

test('sender comes from the session, not the body', async () => {
  const alice = await makeUser();
  const bob = await makeUser();
  const convo = await makeConversation(alice.id, bob.id);
  await request(app)
    .post('/messages')
    .set('Authorization', alice.auth)
    .send({ conversationId: convo.id, text: 'hi', senderId: bob.id })
    .expect(201);
  const saved = await MessageModel.findOne({ conversationId: convo.id });
  expect(saved.senderId.toString()).toBe(alice.id);
});

test('outsiders cannot read or post in a conversation', async () => {
  const alice = await makeUser();
  const bob = await makeUser();
  const mallory = await makeUser();
  const convo = await makeConversation(alice.id, bob.id);
  await request(app).get(`/messages/${convo.id}`).set('Authorization', mallory.auth).expect(404);
  await request(app)
    .post('/messages')
    .set('Authorization', mallory.auth)
    .send({ conversationId: convo.id, text: 'hi' })
    .expect(404);
});
