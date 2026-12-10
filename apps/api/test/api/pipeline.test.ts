import request from 'supertest';
import app from '../../src/app.js';
import ApplicationModel from '../../src/models/application.mongoose.js';
import { updateApplication } from '../../src/services/application.services.js';
import { migrateApplicationStatus } from '../../src/scripts/migrateApplicationStatus.js';
import { clearDatabase, makeAudition, makeUser } from '../fixtures.js';

const letter = 'I have five years of stage experience and would love to audition.';

beforeEach(clearDatabase);

async function setup() {
  const director = await makeUser({ role: 'PRO_DIRECTOR' });
  const otherDirector = await makeUser({ role: 'PRO_DIRECTOR' });
  const admin = await makeUser({ role: 'ADMIN' });
  const applicant = await makeUser();
  const post = await makeAudition(director.id);
  const res = await request(app)
    .post('/applications')
    .set('Authorization', applicant.auth)
    .send({ auditionPostId: post.id, applicationLetter: letter })
    .expect(201);
  const applicationId: string = res.body._id;
  return { director, otherDirector, admin, applicant, post, applicationId };
}

function move(id: string, auth: string, status: string, note?: string) {
  return request(app)
    .patch(`/applications/${id}/status`)
    .set('Authorization', auth)
    .send(note === undefined ? { status } : { status, note });
}

test('a new application starts as applied with one history entry', async () => {
  const { applicant, applicationId } = await setup();
  const application = await ApplicationModel.findById(applicationId).lean();
  expect(application?.applicationStatus).toBe('APPLIED');
  expect(application?.statusHistory).toHaveLength(1);
  expect(application?.statusHistory[0].status).toBe('APPLIED');
  expect(application?.statusHistory[0].changedBy.toString()).toBe(applicant.id);
});

test('the owner walks an application from applied to booked with notes', async () => {
  const { director, applicationId } = await setup();
  const steps = ['SHORTLISTED', 'CALLBACK', 'OFFERED', 'BOOKED'];
  let body;
  for (const status of steps) {
    const res = await move(applicationId, director.auth, status, `moved to ${status}`).expect(200);
    body = res.body;
    expect(body.applicationStatus).toBe(status);
  }
  expect(body.statusHistory.map((entry) => entry.status)).toEqual(['APPLIED', ...steps]);
  for (const entry of body.statusHistory.slice(1)) {
    expect(entry.changedBy._id).toBe(director.id);
    expect(entry.changedBy.fullName).toBe(director.user.fullName);
    expect(entry.note).toBe(`moved to ${entry.status}`);
  }
});

test('moving to the same status is a no-op', async () => {
  const { director, applicationId } = await setup();
  const res = await move(applicationId, director.auth, 'APPLIED').expect(200);
  expect(res.body.statusHistory).toHaveLength(1);
});

test('illegal moves return 409', async () => {
  const { director, applicationId } = await setup();
  await move(applicationId, director.auth, 'BOOKED').expect(409);
  await move(applicationId, director.auth, 'OFFERED').expect(200);
  await move(applicationId, director.auth, 'BOOKED').expect(200);
  await move(applicationId, director.auth, 'REJECTED').expect(409);
  await move(applicationId, director.auth, 'SHORTLISTED').expect(409);
  await move(applicationId, director.auth, 'OFFERED').expect(200);
  const application = await ApplicationModel.findById(applicationId).lean();
  expect(application?.applicationStatus).toBe('OFFERED');
});

test('the update endpoint applies the same rules', async () => {
  const { director, applicationId } = await setup();
  await request(app)
    .put(`/applications/${applicationId}`)
    .set('Authorization', director.auth)
    .send({ applicationStatus: 'BOOKED' })
    .expect(409);
  await request(app)
    .put(`/applications/${applicationId}`)
    .set('Authorization', director.auth)
    .send({ applicationStatus: 'CALLBACK' })
    .expect(200);
});

test('unknown statuses and long notes are rejected', async () => {
  const { director, applicationId } = await setup();
  await move(applicationId, director.auth, 'HIRED').expect(400);
  await move(applicationId, director.auth, 'SHORTLISTED', 'x'.repeat(501)).expect(400);
});

test('a rejected application can be reopened', async () => {
  const { director, applicationId } = await setup();
  await move(applicationId, director.auth, 'REJECTED').expect(200);
  const res = await move(applicationId, director.auth, 'CALLBACK').expect(200);
  expect(res.body.applicationStatus).toBe('CALLBACK');
});

test('a move based on a stale status loses with 409', async () => {
  const { director, applicationId } = await setup();
  await move(applicationId, director.auth, 'SHORTLISTED').expect(200);
  await expect(
    updateApplication(applicationId, { applicationStatus: 'REJECTED' }, director.user._id, 'APPLIED')
  ).rejects.toMatchObject({ statusCode: 409 });
  const application = await ApplicationModel.findById(applicationId).lean();
  expect(application?.applicationStatus).toBe('SHORTLISTED');
  expect(application?.statusHistory).toHaveLength(2);
});

test('only the post owner or an admin can move an application', async () => {
  const { applicant, otherDirector, admin, applicationId } = await setup();
  await move(applicationId, applicant.auth, 'SHORTLISTED').expect(403);
  await move(applicationId, otherDirector.auth, 'SHORTLISTED').expect(403);
  await move(applicationId, admin.auth, 'SHORTLISTED').expect(200);
});

test('the applicant cannot withdraw after being shortlisted', async () => {
  const { director, applicant, applicationId } = await setup();
  await move(applicationId, director.auth, 'SHORTLISTED').expect(200);
  await request(app).delete(`/applications/${applicationId}`).set('Authorization', applicant.auth).expect(409);
  await move(applicationId, director.auth, 'APPLIED').expect(200);
  await request(app).delete(`/applications/${applicationId}`).set('Authorization', applicant.auth).expect(200);
});

test('the audition list filters by status and includes applicant avatar and verification', async () => {
  const { director, post, applicationId } = await setup();
  const second = await makeUser({ avatar: 'https://example.com/a.jpg', verification: 'VERIFIED' });
  const res = await request(app)
    .post('/applications')
    .set('Authorization', second.auth)
    .send({ auditionPostId: post.id, applicationLetter: letter })
    .expect(201);
  await move(res.body._id, director.auth, 'SHORTLISTED').expect(200);

  const all = await request(app).get(`/applications/audition/${post.id}`).set('Authorization', director.auth).expect(200);
  expect(all.body).toHaveLength(2);

  const shortlisted = await request(app)
    .get(`/applications/audition/${post.id}?status=SHORTLISTED`)
    .set('Authorization', director.auth)
    .expect(200);
  expect(shortlisted.body).toHaveLength(1);
  expect(shortlisted.body[0].applicantId.avatar).toBe('https://example.com/a.jpg');
  expect(shortlisted.body[0].applicantId.verification).toBe('VERIFIED');

  const applied = await request(app)
    .get(`/applications/audition/${post.id}?status=APPLIED`)
    .set('Authorization', director.auth)
    .expect(200);
  expect(applied.body.map((item) => item._id)).toEqual([applicationId]);

  await request(app)
    .get(`/applications/audition/${post.id}?status=HIRED`)
    .set('Authorization', director.auth)
    .expect(400);
});

test('the migration maps legacy statuses and is idempotent', async () => {
  const { applicant, post } = await setup();
  const director = await makeUser({ role: 'PRO_DIRECTOR' });
  const other = await makeUser();
  const legacyPost = await makeAudition(director.id);
  await ApplicationModel.collection.insertMany([
    {
      auditionPostId: legacyPost._id,
      applicantId: applicant.user._id,
      applicationLetter: letter,
      applicationStatus: 'PENDING',
      statusHistory: [{ status: 'PENDING', changedBy: applicant.user._id, changedAt: new Date() }],
    },
    {
      auditionPostId: legacyPost._id,
      applicantId: other.user._id,
      applicationLetter: letter,
      applicationStatus: 'APPROVED',
      statusHistory: [
        { status: 'PENDING', changedBy: other.user._id, changedAt: new Date() },
        { status: 'APPROVED', changedBy: director.user._id, changedAt: new Date() },
      ],
    },
  ]);

  const first = await migrateApplicationStatus();
  expect(first).toEqual({ statusUpdates: 2, historyUpdates: 3 });

  const migrated = await ApplicationModel.find({ auditionPostId: legacyPost._id }).sort({ applicantId: 1 }).lean();
  const byApplicant = new Map(migrated.map((item) => [item.applicantId.toString(), item]));
  const pending = byApplicant.get(applicant.id)!;
  const approved = byApplicant.get(other.id)!;
  expect(pending.applicationStatus).toBe('APPLIED');
  expect(pending.statusHistory.map((entry) => entry.status)).toEqual(['APPLIED']);
  expect(approved.applicationStatus).toBe('SHORTLISTED');
  expect(approved.statusHistory.map((entry) => entry.status)).toEqual(['APPLIED', 'SHORTLISTED']);

  const second = await migrateApplicationStatus();
  expect(second).toEqual({ statusUpdates: 0, historyUpdates: 0 });
  expect(await ApplicationModel.countDocuments({ auditionPostId: post._id, applicationStatus: 'APPLIED' })).toBe(1);
});
