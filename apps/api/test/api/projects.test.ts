import request from 'supertest';
import app from '../../src/app.js';
import AuditionPostModel from '../../src/models/auditionPost.mongoose.js';
import { clearDatabase, makeUser } from '../fixtures.js';
import {
  applyAndBook,
  attach,
  createProject,
  getRoster,
  makeAudition,
  makeDirector,
  moveApplication,
  projectBody,
} from '../helpers/projects.js';

beforeEach(clearDatabase);

test('only directors can create projects', async () => {
  const director = await makeDirector();
  const applicant = await makeUser();
  await request(app).post('/projects').set('Authorization', applicant.auth).send(projectBody).expect(403);
  await request(app).post('/projects').send(projectBody).expect(401);
  await request(app).post('/projects').set('Authorization', director.auth).send({ title: 'ab', type: 'FILM' }).expect(400);
  const res = await request(app).post('/projects').set('Authorization', director.auth).send(projectBody).expect(201);
  expect(res.body).toMatchObject({ title: projectBody.title, owner: director.id, status: 'CASTING', postCount: 0, bookedCount: 0 });
});

test('the project list is scoped to its owner and another director gets 403', async () => {
  const director = await makeDirector();
  const other = await makeDirector();
  const admin = await makeUser({ role: 'ADMIN' });
  const id = await createProject(director.auth);
  await createProject(other.auth, { title: 'Another project' });

  const mine = await request(app).get('/projects').set('Authorization', director.auth).expect(200);
  expect(mine.body.map((p) => p._id)).toEqual([id]);
  const all = await request(app).get('/projects').set('Authorization', admin.auth).expect(200);
  expect(all.body).toHaveLength(2);

  await request(app).get(`/projects/${id}`).set('Authorization', director.auth).expect(200);
  await request(app).get(`/projects/${id}`).set('Authorization', admin.auth).expect(200);
  await request(app).get(`/projects/${id}`).set('Authorization', other.auth).expect(403);
  await request(app).put(`/projects/${id}`).set('Authorization', other.auth).send({ title: 'Stolen title' }).expect(403);
  await request(app).delete(`/projects/${id}`).set('Authorization', other.auth).expect(403);
  await request(app).get(`/projects/${id}/roster`).set('Authorization', other.auth).expect(403);
  await request(app).get('/projects/not-an-id').set('Authorization', director.auth).expect(404);
});

test('the owner can update a project', async () => {
  const director = await makeDirector();
  const id = await createProject(director.auth);
  const res = await request(app)
    .put(`/projects/${id}`)
    .set('Authorization', director.auth)
    .send({ status: 'IN_PRODUCTION', title: 'New title', owner: 'ignored' })
    .expect(200);
  expect(res.body).toMatchObject({ status: 'IN_PRODUCTION', title: 'New title', owner: director.id });
  await request(app).put(`/projects/${id}`).set('Authorization', director.auth).send({ status: 'NOPE' }).expect(400);
});

test('attaching requires owning both the project and the post, and a second project moves the post', async () => {
  const director = await makeDirector();
  const other = await makeDirector();
  const first = await createProject(director.auth);
  const second = await createProject(director.auth, { title: 'Second project' });
  const foreign = await createProject(other.auth, { title: 'Foreign project' });
  const post = await makeAudition(director.id);
  const foreignPost = await makeAudition(other.id);

  await attach(first, foreignPost.id, director.auth).expect(403);
  await attach(foreign, post.id, director.auth).expect(403);
  await attach(first, '64b000000000000000000000', director.auth).expect(404);

  const res = await attach(first, post.id, director.auth).expect(200);
  expect(res.body.posts.map((p) => p._id)).toEqual([post.id]);
  expect(res.body.postCount).toBe(1);

  await attach(second, post.id, director.auth).expect(200);
  expect((await AuditionPostModel.findById(post.id).lean())?.project?.toString()).toBe(second);
  const firstDetail = await request(app).get(`/projects/${first}`).set('Authorization', director.auth).expect(200);
  expect(firstDetail.body.posts).toHaveLength(0);

  await request(app).delete(`/projects/${second}/auditionposts/${post.id}`).set('Authorization', other.auth).expect(403);
  await request(app).delete(`/projects/${first}/auditionposts/${post.id}`).set('Authorization', director.auth).expect(404);
  await request(app).delete(`/projects/${second}/auditionposts/${post.id}`).set('Authorization', director.auth).expect(200);
  expect((await AuditionPostModel.findById(post.id).lean())?.project).toBeUndefined();
});

test('the roster follows booked applications through the status endpoint', async () => {
  const director = await makeDirector();
  const id = await createProject(director.auth);
  const actorPost = await makeAudition(director.id, { title: 'Lead actress', talents: ['ACTOR'] });
  const crewPost = await makeAudition(director.id, { title: 'Lighting', talents: ['GAFFER'] });
  await attach(id, actorPost.id, director.auth).expect(200);
  await attach(id, crewPost.id, director.auth).expect(200);

  let roster = (await getRoster(id, director.auth).expect(200)).body;
  expect(roster.cast).toHaveLength(0);
  expect(roster.openRoles.map((p) => p.title).sort()).toEqual(['Lead actress', 'Lighting']);

  const actor = await applyAndBook(actorPost.id, director.auth);
  const gaffer = await applyAndBook(crewPost.id, director.auth);

  roster = (await getRoster(id, director.auth).expect(200)).body;
  expect(roster.cast).toHaveLength(1);
  expect(roster.cast[0]).toMatchObject({
    source: 'booked',
    department: 'CAST',
    roleTitle: 'Lead actress',
    name: actor.applicant.user.fullName,
    applicationId: actor.applicationId,
    auditionPostId: actorPost.id,
  });
  expect(roster.cast[0].user._id).toBe(actor.applicant.id);
  expect(roster.cast[0].bookedAt).toEqual(expect.any(String));
  expect(roster.crew).toHaveLength(1);
  expect(roster.crew[0]).toMatchObject({ department: 'CREW', roleTitle: 'Lighting', applicationId: gaffer.applicationId });
  expect(roster.openRoles).toHaveLength(0);

  const detail = await request(app).get(`/projects/${id}`).set('Authorization', director.auth).expect(200);
  expect(detail.body.bookedCount).toBe(2);
  expect(detail.body.posts.find((p) => p._id === actorPost.id).statusCounts).toEqual({ BOOKED: 1 });

  await moveApplication(actor.applicationId, director.auth, 'OFFERED').expect(200);
  roster = (await getRoster(id, director.auth).expect(200)).body;
  expect(roster.cast).toHaveLength(0);
  expect(roster.crew).toHaveLength(1);
  expect(roster.openRoles.map((p) => p.title)).toEqual(['Lead actress']);
});

test('manual members can be added and removed', async () => {
  const director = await makeDirector();
  const other = await makeDirector();
  const crewMember = await makeUser({ talent: 'GAFFER' });
  const id = await createProject(director.auth);
  const member = { name: 'Abebe Bikila', roleTitle: 'Sound recordist', department: 'CREW' };

  await request(app).post(`/projects/${id}/members`).set('Authorization', other.auth).send(member).expect(403);
  await request(app).post(`/projects/${id}/members`).set('Authorization', director.auth).send({ ...member, department: 'X' }).expect(400);
  await request(app).post(`/projects/${id}/members`).set('Authorization', director.auth).send({ ...member, userId: '64b000000000000000000000' }).expect(404);

  await request(app).post(`/projects/${id}/members`).set('Authorization', director.auth).send(member).expect(201);
  const res = await request(app)
    .post(`/projects/${id}/members`)
    .set('Authorization', director.auth)
    .send({ name: 'Selam', roleTitle: 'Lead', department: 'CAST', userId: crewMember.id })
    .expect(201);
  expect(res.body.crew).toHaveLength(1);
  expect(res.body.crew[0]).toMatchObject({ source: 'manual', name: 'Abebe Bikila' });
  expect(res.body.cast[0].user._id).toBe(crewMember.id);

  await request(app).delete(`/projects/${id}/members/${res.body.crew[0]._id}`).set('Authorization', other.auth).expect(403);
  const removed = await request(app)
    .delete(`/projects/${id}/members/${res.body.crew[0]._id}`)
    .set('Authorization', director.auth)
    .expect(200);
  expect(removed.body.crew).toHaveLength(0);
  expect(removed.body.cast).toHaveLength(1);
  await request(app).delete(`/projects/${id}/members/${res.body.crew[0]._id}`).set('Authorization', director.auth).expect(404);
});

test('deleting a project keeps its posts with project unset', async () => {
  const director = await makeDirector();
  const id = await createProject(director.auth);
  const post = await makeAudition(director.id);
  await attach(id, post.id, director.auth).expect(200);

  await request(app).delete(`/projects/${id}`).set('Authorization', director.auth).expect(200);
  await request(app).get(`/projects/${id}`).set('Authorization', director.auth).expect(404);
  const kept = await AuditionPostModel.findById(post.id).lean();
  expect(kept).not.toBeNull();
  expect(kept?.project).toBeUndefined();
});

test('the summary endpoint exposes only the id, title and type', async () => {
  const director = await makeDirector();
  const viewer = await makeUser();
  const id = await createProject(director.auth);
  const res = await request(app).get(`/projects/${id}/summary`).set('Authorization', viewer.auth).expect(200);
  expect(res.body).toEqual({ _id: id, title: projectBody.title, type: 'FILM' });
  await request(app).get(`/projects/${id}/summary`).expect(401);
});
