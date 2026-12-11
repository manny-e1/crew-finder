import request from 'supertest';
import app from '../../src/app.js';
import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import {
  notifyMatchingUsers,
  setTelegramSender,
  type TelegramSender,
} from '../../src/services/telegram.services.js';
import { auditionBody, clearDatabase, makeUser } from '../fixtures.js';
import { count, db, tables } from '../helpers/db.js';
import {
  clearTelegramEnv,
  setTelegramEnv,
  startUpdate,
  waitFor,
  webhookSecret,
} from '../helpers/sharing.js';

const SLOW_TEST_MS = 20000;

type Sent = { method: string; body: Record<string, any> };

let sent: Sent[] = [];
let senderImpl: TelegramSender;

const fakeSender: TelegramSender = (method, body) => senderImpl(method, body);

function okSender(): TelegramSender {
  return async (method, body) => {
    sent.push({ method, body });
    return { ok: true, status: 200 };
  };
}

function tokenFromUrl(url: string) {
  return new URL(url).searchParams.get('start')!;
}

function postWebhook(update: unknown, secret = webhookSecret) {
  return request(app)
    .post('/telegram/webhook')
    .set('X-Telegram-Bot-Api-Secret-Token', secret)
    .send(update);
}

async function linkUser(auth: string, chatId: number) {
  const res = await request(app).post('/telegram/link-token').set('Authorization', auth).expect(201);
  await postWebhook(startUpdate(chatId, `/start ${tokenFromUrl(res.body.url)}`)).expect(200);
}

beforeAll(() => setTelegramSender(fakeSender));
afterAll(() => {
  setTelegramSender(null);
  clearTelegramEnv();
});

beforeEach(async () => {
  await clearDatabase();
  sent = [];
  senderImpl = okSender();
  setTelegramEnv();
});

test('status reports not configured, and linking returns 503, with no env', async () => {
  clearTelegramEnv();
  const { auth } = await makeUser();
  const res = await request(app).get('/telegram/status').set('Authorization', auth).expect(200);
  expect(res.body).toEqual({ configured: false, linked: false });
  const linkToken = await request(app).post('/telegram/link-token').set('Authorization', auth).expect(503);
  expect(linkToken.body.message).toBe('Telegram alerts are not set up on this server');
  await postWebhook(startUpdate(1, '/start')).expect(503);
  expect(await notifyMatchingUsers(randomUUID())).toBe(0);
}, SLOW_TEST_MS);

test('status and link-token need a signed-in user', async () => {
  await request(app).get('/telegram/status').expect(401);
  await request(app).post('/telegram/link-token').expect(401);
  await request(app).delete('/telegram/link').expect(401);
}, SLOW_TEST_MS);

test('the link-token round trip links the chat', async () => {
  const { auth, id } = await makeUser();
  const res = await request(app).post('/telegram/link-token').set('Authorization', auth).expect(201);
  expect(res.body.url).toMatch(/^https:\/\/t\.me\/crew_finder_test_bot\?start=[a-f\d]{32}$/);
  const token = tokenFromUrl(res.body.url);
  const [stored] = await db
    .select()
    .from(tables.telegramLinkTokens)
    .where(eq(tables.telegramLinkTokens.user, id));
  expect(stored?.tokenHash).not.toBe(token);
  expect(stored!.expiresAt.getTime() - Date.now()).toBeGreaterThan(14 * 60 * 1000);

  await postWebhook(startUpdate(4242, `/start ${token}`)).expect(200);

  const [link] = await db.select().from(tables.telegramLinks).where(eq(tables.telegramLinks.user, id));
  expect(link?.chatId).toBe('4242');
  expect(await count(tables.telegramLinkTokens)).toBe(0);
  expect(sent[0].body.chat_id).toBe('4242');
  expect(sent[0].body.text).toMatch(/Connected/);

  const status = await request(app).get('/telegram/status').set('Authorization', auth).expect(200);
  expect(status.body).toEqual({ configured: true, linked: true, botUsername: 'crew_finder_test_bot' });

  await request(app).delete('/telegram/link').set('Authorization', auth).expect(204);
  expect(await count(tables.telegramLinks)).toBe(0);
}, SLOW_TEST_MS);

test('a wrong or missing webhook secret gives 403', async () => {
  await postWebhook(startUpdate(1, '/start'), 'wrong-secret').expect(403);
  await request(app).post('/telegram/webhook').send(startUpdate(1, '/start')).expect(403);
  expect(sent).toHaveLength(0);
}, SLOW_TEST_MS);

test('bare /start replies with instructions and unknown updates still get 200', async () => {
  await postWebhook(startUpdate(7, '/start')).expect(200);
  expect(sent).toHaveLength(1);
  expect(sent[0].body.text).toMatch(/Connect Telegram/);
  await postWebhook({ update_id: 1, edited_message: {} }).expect(200);
  await postWebhook({}).expect(200);
  expect(await count(tables.telegramLinks)).toBe(0);
}, SLOW_TEST_MS);

test('an expired or reused token does not link', async () => {
  const { auth, id } = await makeUser();
  const res = await request(app).post('/telegram/link-token').set('Authorization', auth).expect(201);
  const token = tokenFromUrl(res.body.url);

  await db
    .update(tables.telegramLinkTokens)
    .set({ expiresAt: new Date(Date.now() - 1000) })
    .where(eq(tables.telegramLinkTokens.user, id));
  await postWebhook(startUpdate(11, `/start ${token}`)).expect(200);
  expect(await count(tables.telegramLinks)).toBe(0);
  expect(sent[0].body.text).toMatch(/expired/);

  const fresh = await request(app).post('/telegram/link-token').set('Authorization', auth).expect(201);
  const freshToken = tokenFromUrl(fresh.body.url);
  await postWebhook(startUpdate(11, `/start ${freshToken}`)).expect(200);
  expect(await count(tables.telegramLinks)).toBe(1);

  await postWebhook(startUpdate(12, `/start ${freshToken}`)).expect(200);
  const links = await db.select().from(tables.telegramLinks);
  expect(links.map((link) => link.chatId)).toEqual(['11']);
}, SLOW_TEST_MS);

test('/stop unlinks the chat', async () => {
  const { auth } = await makeUser();
  await linkUser(auth, 99);
  expect(await count(tables.telegramLinks)).toBe(1);
  await postWebhook(startUpdate(99, '/stop')).expect(200);
  expect(await count(tables.telegramLinks)).toBe(0);
}, SLOW_TEST_MS);

test('creating a post notifies matching users only', async () => {
  const director = await makeUser({ role: 'PRO_DIRECTOR', talent: 'ACTOR' });
  const matching = await makeUser({ talent: 'DIRECTOR', otherTalents: ['ACTOR'], address: { country: 'Ethiopia', region: 'addis' } });
  const wrongTalent = await makeUser({ talent: 'EDITOR' });
  const wrongGender = await makeUser({ gender: 'MALE' });
  const wrongRegion = await makeUser({ address: { country: 'Ethiopia', region: 'Hawassa' } });
  const inactive = await makeUser();
  await linkUser(director.auth, 1);
  await linkUser(matching.auth, 2);
  await linkUser(wrongTalent.auth, 3);
  await linkUser(wrongGender.auth, 4);
  await linkUser(wrongRegion.auth, 5);
  await linkUser(inactive.auth, 6);
  await db.update(tables.users).set({ isActive: false }).where(eq(tables.users._id, inactive.id));
  sent = [];

  const res = await request(app)
    .post('/auditionposts')
    .set('Authorization', director.auth)
    .send({ ...auditionBody, title: 'Lead <role>' })
    .expect(201);

  await waitFor(() => sent.length > 0);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(sent).toHaveLength(1);
  const [message] = sent;
  expect(message.method).toBe('sendMessage');
  expect(message.body.chat_id).toBe('2');
  expect(message.body.parse_mode).toBe('HTML');
  expect(message.body.text).toContain('Lead &lt;role&gt;');
  expect(message.body.text).toContain('Talents: ACTOR');
  expect(message.body.text).toContain('Region: Addis Ababa');
  expect(message.body.reply_markup.inline_keyboard[0][0]).toMatchObject({
    text: 'View audition',
    url: expect.stringContaining(`/auditions/${res.body._id}`),
  });
}, SLOW_TEST_MS);

test('a post with a high-severity scam signal reaches no one, a clean one does', async () => {
  const director = await makeUser({ role: 'PRO_DIRECTOR', talent: 'ACTOR' });
  const matching = await makeUser({ talent: 'DIRECTOR', otherTalents: ['ACTOR'], address: { country: 'Ethiopia', region: 'addis' } });
  await linkUser(matching.auth, 2);
  sent = [];

  const flagged = await request(app)
    .post('/auditionposts')
    .set('Authorization', director.auth)
    .send({ ...auditionBody, text: `${auditionBody.text} registration fee 500 birr` })
    .expect(201);
  await waitFor(async () => (await count(tables.postFlags, eq(tables.postFlags.auditionPost, flagged.body._id))) === 1);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(sent).toHaveLength(0);

  await request(app).post('/auditionposts').set('Authorization', director.auth).send(auditionBody).expect(201);
  await waitFor(() => sent.length > 0);
  expect(sent).toHaveLength(1);
}, SLOW_TEST_MS);

test('a sender error does not fail post creation, and a 403 removes the link', async () => {
  const director = await makeUser({ role: 'PRO_DIRECTOR', talent: 'DIRECTOR' });
  const blocked = await makeUser();
  const failing = await makeUser();
  await linkUser(blocked.auth, 21);
  await linkUser(failing.auth, 22);

  const calls: string[] = [];
  senderImpl = async (_method, body) => {
    calls.push(body.chat_id as string);
    if (body.chat_id === '21') return { ok: false, status: 403, description: 'blocked' };
    throw new Error('network down');
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    await request(app).post('/auditionposts').set('Authorization', director.auth).send(auditionBody).expect(201);
    await waitFor(() => calls.length === 2);
    await waitFor(async () => (await count(tables.telegramLinks, eq(tables.telegramLinks.chatId, '21'))) === 0);
  } finally {
    console.error = originalError;
  }
  expect(await count(tables.auditionPosts)).toBe(1);
  expect(await count(tables.telegramLinks, eq(tables.telegramLinks.chatId, '22'))).toBe(1);
}, SLOW_TEST_MS);
