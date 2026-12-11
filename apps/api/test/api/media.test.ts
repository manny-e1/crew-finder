import request from 'supertest';
import app from '../../src/app.js';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { setMediaStore } from '../../src/utils/uploadMedia.js';
import { clearDatabase, makeAudition, makeUser } from '../fixtures.js';
import { count, tables } from '../helpers/db.js';
import { makeFakeStore, mp4Bytes, pngBytes, wavBytes } from '../helpers/media.js';

const letter = 'I have five years of stage experience and would love to audition.';
const mp4 = { filename: 'reel.mp4', contentType: 'video/mp4' };

let fake: ReturnType<typeof makeFakeStore>;

beforeEach(async () => {
  await clearDatabase();
  fake = makeFakeStore();
  setMediaStore(fake.store);
});

afterAll(() => setMediaStore(null));

const postReel = (auth: string, body = mp4Bytes(), opts = mp4) =>
  request(app).post('/media/reels').set('Authorization', auth).attach('file', body, opts);

async function applied() {
  const { applicantAuth, applicantId, directorAuth, thirdAuth, appId, postId } = await (async () => {
    const director = await makeUser({ role: 'PRO_DIRECTOR' });
    const applicant = await makeUser();
    const third = await makeUser();
    const post = await makeAudition(director.id);
    const res = await request(app)
      .post('/applications')
      .set('Authorization', applicant.auth)
      .send({ auditionPostId: post._id, applicationLetter: letter })
      .expect(201);
    return {
      applicantAuth: applicant.auth,
      applicantId: applicant.id,
      directorAuth: director.auth,
      thirdAuth: third.auth,
      appId: res.body._id ?? res.body.id,
      postId: post._id as string,
    };
  })();
  return { applicantAuth, applicantId, directorAuth, thirdAuth, appId, postId };
}

const putTape = (appId: string, auth: string, body = mp4Bytes()) =>
  request(app)
    .put(`/media/applications/${appId}/self-tape`)
    .set('Authorization', auth)
    .attach('file', body, { filename: 'tape.mp4', contentType: 'video/mp4' });

test('a valid mp4 uploads and appears publicly', async () => {
  const user = await makeUser();
  const res = await postReel(user.auth).field('title', 'My reel').expect(201);
  expect(res.body.kind).toBe('REEL');
  expect(res.body.publicId).toBeUndefined();
  const list = await request(app).get(`/media/users/${user.id}`).expect(200);
  expect(list.body.reels).toHaveLength(1);
  expect(list.body.reels[0].title).toBe('My reel');
  expect(list.body.voiceSamples).toEqual([]);
});

test('voice samples accept audio', async () => {
  const user = await makeUser();
  await request(app)
    .post('/media/voice-samples')
    .set('Authorization', user.auth)
    .attach('file', wavBytes(), { filename: 'v.wav', contentType: 'audio/wav' })
    .expect(201);
  const list = await request(app).get(`/media/users/${user.id}`).expect(200);
  expect(list.body.voiceSamples).toHaveLength(1);
});

test('uploads need authentication', async () => {
  await request(app)
    .post('/media/reels')
    .attach('file', mp4Bytes(), mp4)
    .expect(401);
});

test('a fourth reel gives 409 and its asset is destroyed', async () => {
  const user = await makeUser();
  for (let i = 0; i < 3; i += 1) await postReel(user.auth).expect(201);
  await postReel(user.auth).expect(409);
  expect(await count(tables.mediaAssets)).toBe(3);
  expect(fake.destroyed).toEqual([fake.uploaded[3]]);
});

test('png bytes under an mp4 name give 400', async () => {
  const user = await makeUser();
  await postReel(user.auth, pngBytes()).expect(400);
  expect(fake.uploaded).toHaveLength(0);
  expect(await count(tables.mediaAssets)).toBe(0);
});

test('a disallowed type gives 400', async () => {
  const user = await makeUser();
  await postReel(user.auth, mp4Bytes(), {
    filename: 'reel.exe',
    contentType: 'application/octet-stream',
  }).expect(400);
});

test('an oversized file gives 400', async () => {
  const user = await makeUser();
  const big = Buffer.concat([wavBytes(), Buffer.alloc(10 * 1024 * 1024)]);
  await request(app)
    .post('/media/voice-samples')
    .set('Authorization', user.auth)
    .attach('file', big, { filename: 'v.wav', contentType: 'audio/wav' })
    .expect(400);
  expect(fake.uploaded).toHaveLength(0);
});

test('a title over 80 characters gives 400', async () => {
  const user = await makeUser();
  await postReel(user.auth).field('title', 'x'.repeat(81)).expect(400);
  expect(fake.destroyed).toHaveLength(1);
});

test('the owner can delete and others get 403', async () => {
  const owner = await makeUser();
  const other = await makeUser();
  const res = await postReel(owner.auth).expect(201);
  await request(app).delete(`/media/${res.body._id}`).set('Authorization', other.auth).expect(403);
  await request(app).delete(`/media/${res.body._id}`).set('Authorization', owner.auth).expect(200);
  expect(await count(tables.mediaAssets)).toBe(0);
  expect(fake.destroyed).toEqual([fake.uploaded[0]]);
});

test('self-tape upload and replace destroy the old tape', async () => {
  const { applicantAuth, appId } = await applied();
  await putTape(appId, applicantAuth).expect(200);
  await putTape(appId, applicantAuth).expect(200);
  expect(await count(tables.mediaAssets, eq(tables.mediaAssets.kind, 'SELF_TAPE'))).toBe(1);
  expect(fake.destroyed).toEqual([fake.uploaded[0]]);
  const res = await request(app)
    .get(`/media/applications/${appId}/self-tape`)
    .set('Authorization', applicantAuth)
    .expect(200);
  expect(res.body.url).toContain(fake.uploaded[1]);
});

test('the post owner reads the tape and a third user gets 403', async () => {
  const { applicantAuth, directorAuth, thirdAuth, appId } = await applied();
  await request(app)
    .get(`/media/applications/${appId}/self-tape`)
    .set('Authorization', directorAuth)
    .expect(404);
  await putTape(appId, applicantAuth).expect(200);
  await request(app)
    .get(`/media/applications/${appId}/self-tape`)
    .set('Authorization', directorAuth)
    .expect(200);
  await request(app)
    .get(`/media/applications/${appId}/self-tape`)
    .set('Authorization', thirdAuth)
    .expect(403);
});

test('the batch endpoint lists tape application ids for the post owner and admins only', async () => {
  const { applicantAuth, directorAuth, thirdAuth, appId, postId } = await applied();
  const admin = await makeUser({ role: 'ADMIN' });
  const url = `/media/auditions/${postId}/self-tapes`;
  const empty = await request(app).get(url).set('Authorization', directorAuth).expect(200);
  expect(empty.body).toEqual({ applicationIds: [] });
  await putTape(appId, applicantAuth).expect(200);
  const owner = await request(app).get(url).set('Authorization', directorAuth).expect(200);
  expect(owner.body).toEqual({ applicationIds: [appId] });
  const adminRes = await request(app).get(url).set('Authorization', admin.auth).expect(200);
  expect(adminRes.body).toEqual({ applicationIds: [appId] });
  await request(app).get(url).set('Authorization', thirdAuth).expect(403);
  await request(app).get(url).set('Authorization', applicantAuth).expect(403);
  await request(app).get(url).expect(401);
  await request(app)
    .get(`/media/auditions/${randomUUID()}/self-tapes`)
    .set('Authorization', directorAuth)
    .expect(404);
  await request(app).get('/media/auditions/nope/self-tapes').set('Authorization', directorAuth).expect(400);
});

test('only the applicant can upload a self-tape', async () => {
  const { directorAuth, thirdAuth, appId } = await applied();
  await putTape(appId, thirdAuth).expect(403);
  await putTape(appId, directorAuth).expect(403);
  expect(fake.uploaded).toHaveLength(0);
});

test('the applicant can remove a self-tape and others cannot', async () => {
  const { applicantAuth, thirdAuth, appId } = await applied();
  await putTape(appId, applicantAuth).expect(200);
  await request(app)
    .delete(`/media/applications/${appId}/self-tape`)
    .set('Authorization', thirdAuth)
    .expect(403);
  await request(app)
    .delete(`/media/applications/${appId}/self-tape`)
    .set('Authorization', applicantAuth)
    .expect(200);
  expect(fake.destroyed).toEqual([fake.uploaded[0]]);
});

test('with no store and no env, uploads give 503 and reads still work', async () => {
  const saved = { ...process.env };
  delete process.env.CLOUD_NAME;
  delete process.env.API_KEY;
  delete process.env.API_SECRET;
  setMediaStore(null);
  try {
    const user = await makeUser();
    const res = await postReel(user.auth).expect(503);
    expect(res.body.message).toBe('Media uploads are not configured');
    await request(app).get(`/media/users/${user.id}`).expect(200);
  } finally {
    Object.assign(process.env, saved);
  }
});
