import request from 'supertest';
import app from '../../src/app.js';
import ApplicationModel from '../../src/models/application.mongoose.js';
import AuditionPostModel from '../../src/models/auditionPost.mongoose.js';
import PostFlagModel from '../../src/models/postFlag.mongoose.js';
import { auditionBody, clearDatabase, makeAudition, makeUser } from '../fixtures.js';

const scamText = 'Registration fee 500 birr, call 0911223344';

beforeEach(clearDatabase);

async function setup() {
  const admin = await makeUser({ role: 'ADMIN' });
  const director = await makeUser({ role: 'PRO_DIRECTOR', talent: 'DIRECTOR' });
  return { admin, director };
}

async function createPost(auth: string, text: string) {
  const res = await request(app)
    .post('/auditionposts')
    .set('Authorization', auth)
    .send({ ...auditionBody, text })
    .expect(201);
  return res.body._id as string;
}

const review = (id: string, auth: string, body: object) =>
  request(app).put(`/flags/${id}/review`).set('Authorization', auth).send(body);

test('a scam post is flagged with both codes', async () => {
  const { admin, director } = await setup();
  const postId = await createPost(director.auth, scamText);
  const res = await request(app).get('/flags').set('Authorization', admin.auth).expect(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0].auditionPost._id).toBe(postId);
  expect(res.body[0].signals.map((s) => s.code).sort()).toEqual(['OFF_PLATFORM_CONTACT', 'UPFRONT_FEE']);
});

test('a clean post is not flagged', async () => {
  const { director } = await setup();
  await createPost(director.auth, 'A lead actor for a ten minute short film.');
  expect(await PostFlagModel.countDocuments()).toBe(0);
});

test('editing out the scam text clears an open flag', async () => {
  const { director } = await setup();
  const postId = await createPost(director.auth, scamText);
  expect(await PostFlagModel.countDocuments()).toBe(1);
  await request(app)
    .put(`/auditionposts/${postId}`)
    .set('Authorization', director.auth)
    .send({ text: 'A lead actor for a ten minute short film.' })
    .expect(200);
  expect(await PostFlagModel.countDocuments()).toBe(0);
});

test('a dismissed flag reopens when new scam text is added', async () => {
  const { admin, director } = await setup();
  const postId = await createPost(director.auth, scamText);
  const flag = await PostFlagModel.findOne();
  await review(flag!.id, admin.auth, { decision: 'dismissed', action: 'none', adminNote: 'Looks fine' }).expect(200);
  await request(app)
    .put(`/auditionposts/${postId}`)
    .set('Authorization', director.auth)
    .send({ title: 'Lead role in a short film', text: 'Audition fee 900 birr, telebirr only' })
    .expect(200);
  const reopened = await PostFlagModel.findOne();
  expect(reopened!.status).toBe('open');
  expect(reopened!.action).toBe('none');
});

test('a dismissed flag stays dismissed when the post is unchanged', async () => {
  const { admin, director } = await setup();
  const postId = await createPost(director.auth, scamText);
  const flag = await PostFlagModel.findOne();
  await review(flag!.id, admin.auth, { decision: 'dismissed', action: 'none', adminNote: 'Looks fine' }).expect(200);
  await request(app)
    .put(`/auditionposts/${postId}`)
    .set('Authorization', director.auth)
    .send({ region: 'Adama' })
    .expect(200);
  expect((await PostFlagModel.findOne())!.status).toBe('dismissed');
});

test('only admins can list, review and rescan', async () => {
  const { director } = await setup();
  await createPost(director.auth, scamText);
  const flag = await PostFlagModel.findOne();
  await request(app).get('/flags').set('Authorization', director.auth).expect(403);
  await request(app).get('/flags').expect(401);
  await review(flag!.id, director.auth, { decision: 'dismissed', action: 'none', adminNote: 'Looks fine' }).expect(403);
  await request(app).post('/flags/rescan').set('Authorization', director.auth).expect(403);
});

test('close_post stops applications', async () => {
  const { admin, director } = await setup();
  const postId = await createPost(director.auth, scamText);
  const flag = await PostFlagModel.findOne();
  await review(flag!.id, admin.auth, { decision: 'actioned', action: 'close_post', adminNote: 'Asks for fees' }).expect(200);
  expect((await AuditionPostModel.findById(postId))!.isAcceptingApplication).toBe(false);
  const applicant = await makeUser();
  await request(app)
    .post('/applications')
    .set('Authorization', applicant.auth)
    .send({ auditionPostId: postId, applicationLetter: 'I have five years of stage experience and would love to audition.' })
    .expect((res) => expect(res.status).toBeGreaterThanOrEqual(400));
  expect(await ApplicationModel.countDocuments()).toBe(0);
});

test('delete_post removes the post and keeps the record', async () => {
  const { admin, director } = await setup();
  const postId = await createPost(director.auth, scamText);
  const flag = await PostFlagModel.findOne();
  await review(flag!.id, admin.auth, { decision: 'actioned', action: 'delete_post', adminNote: 'Asks for fees' }).expect(200);
  expect(await AuditionPostModel.findById(postId)).toBeNull();
  expect((await PostFlagModel.findById(flag!.id))!.status).toBe('actioned');
});

test('reviewing twice gives 409', async () => {
  const { admin, director } = await setup();
  await createPost(director.auth, scamText);
  const flag = await PostFlagModel.findOne();
  const body = { decision: 'dismissed', action: 'none', adminNote: 'Looks fine' };
  await review(flag!.id, admin.auth, body).expect(200);
  await review(flag!.id, admin.auth, body).expect(409);
});

test('review validates decision, action and note', async () => {
  const { admin, director } = await setup();
  await createPost(director.auth, scamText);
  const flag = await PostFlagModel.findOne();
  await review(flag!.id, admin.auth, { decision: 'actioned', action: 'none', adminNote: 'Asks for fees' }).expect(400);
  await review(flag!.id, admin.auth, { decision: 'dismissed', action: 'none', adminNote: 'x' }).expect(400);
});

test('deleting a post removes its open flag', async () => {
  const { director } = await setup();
  const postId = await createPost(director.auth, scamText);
  await request(app).delete(`/auditionposts/${postId}`).set('Authorization', director.auth).expect(200);
  expect(await PostFlagModel.countDocuments()).toBe(0);
});

test('rescan flags posts created without events', async () => {
  const { admin, director } = await setup();
  await makeAudition(director.id, { text: scamText });
  await makeAudition(director.id);
  const res = await request(app).post('/flags/rescan').set('Authorization', admin.auth).expect(200);
  expect(res.body).toEqual({ scanned: 2, flagged: 1 });
});

test('status filter works and rejects bad values', async () => {
  const { admin, director } = await setup();
  await createPost(director.auth, scamText);
  await request(app).get('/flags?status=dismissed').set('Authorization', admin.auth).expect(200, []);
  await request(app).get('/flags?status=bogus').set('Authorization', admin.auth).expect(400);
});
