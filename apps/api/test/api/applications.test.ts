import request from 'supertest';
import app from '../../src/app.js';
import ApplicationModel from '../../src/models/application.mongoose.js';
import { clearDatabase, makeAudition, makeUser } from '../fixtures.js';

const letter = 'I have five years of stage experience and would love to audition.';

beforeEach(clearDatabase);

async function setup() {
  const director = await makeUser({ role: 'PRO_DIRECTOR' });
  const applicant = await makeUser();
  const other = await makeUser();
  const post = await makeAudition(director.id);
  return { director, applicant, other, post };
}

test('applicant can apply once', async () => {
  const { applicant, post } = await setup();
  const body = { auditionPostId: post.id, applicationLetter: letter };
  await request(app).post('/applications').set('Authorization', applicant.auth).send(body).expect(201);
  await request(app).post('/applications').set('Authorization', applicant.auth).send(body).expect(400);
  expect(await ApplicationModel.countDocuments()).toBe(1);
});

test('closed auditions take no applications', async () => {
  const { director, applicant } = await setup();
  const closed = await makeAudition(director.id, { isAcceptingApplication: false });
  await request(app)
    .post('/applications')
    .set('Authorization', applicant.auth)
    .send({ auditionPostId: closed.id, applicationLetter: letter })
    .expect(400);
});

test('only the applicant, post owner or admin can read an application', async () => {
  const { director, applicant, other, post } = await setup();
  const res = await request(app)
    .post('/applications')
    .set('Authorization', applicant.auth)
    .send({ auditionPostId: post.id, applicationLetter: letter })
    .expect(201);
  const appId = res.body._id ?? res.body.id;
  await request(app).get(`/applications/${appId}`).set('Authorization', applicant.auth).expect(200);
  await request(app).get(`/applications/${appId}`).set('Authorization', director.auth).expect(200);
  await request(app).get(`/applications/${appId}`).set('Authorization', other.auth).expect(403);
});

test('only the post owner can list its applications', async () => {
  const { director, other, post } = await setup();
  await request(app).get(`/applications/audition/${post.id}`).set('Authorization', director.auth).expect(200);
  await request(app).get(`/applications/audition/${post.id}`).set('Authorization', other.auth).expect(403);
});

test('bulk delete needs an admin', async () => {
  const { applicant } = await setup();
  await request(app).delete('/applications').set('Authorization', applicant.auth).expect(403);
});
