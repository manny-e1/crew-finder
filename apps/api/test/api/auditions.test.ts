import request from 'supertest';
import app from '../../src/app.js';
import AuditionPostModel from '../../src/models/auditionPost.mongoose.js';
import { auditionBody, clearDatabase, makeAudition, makeUser } from '../fixtures.js';

beforeEach(clearDatabase);

describe('creating auditions', () => {
  test('directors can post', async () => {
    const { auth, id } = await makeUser({ role: 'PRO_DIRECTOR', talent: 'DIRECTOR' });
    const res = await request(app).post('/auditionposts').set('Authorization', auth).send(auditionBody).expect(201);
    expect(res.body.author).toBe(id);
  });

  test('applicants cannot post', async () => {
    const { auth } = await makeUser();
    await request(app).post('/auditionposts').set('Authorization', auth).send(auditionBody).expect(403);
  });
});

describe('changing auditions', () => {
  test('only the author can edit or delete', async () => {
    const { id: authorId } = await makeUser({ role: 'PRO_DIRECTOR' });
    const { auth: otherAuth } = await makeUser({ role: 'PRO_DIRECTOR' });
    const post = await makeAudition(authorId);
    await request(app).put(`/auditionposts/${post.id}`).set('Authorization', otherAuth).send({ title: 'Hijacked' }).expect(403);
    await request(app).delete(`/auditionposts/${post.id}`).set('Authorization', otherAuth).expect(403);
    expect((await AuditionPostModel.findById(post.id)).title).toBe(auditionBody.title);
  });

  test('bulk delete needs an admin', async () => {
    const { id, auth } = await makeUser({ role: 'PRO_DIRECTOR' });
    await makeAudition(id);
    await request(app).delete('/auditionposts').set('Authorization', auth).expect(403);
    expect(await AuditionPostModel.countDocuments()).toBe(1);
  });
});

describe('listing auditions', () => {
  test('returns a page of results', async () => {
    const { id, auth } = await makeUser({ role: 'PRO_DIRECTOR' });
    await Promise.all([1, 2, 3].map((n) => makeAudition(id, { title: `Role ${n}` })));
    const res = await request(app).get('/auditionposts?limit=2&page=1').set('Authorization', auth).expect(200);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.total).toBe(3);
    expect(res.body.pageCount).toBe(2);
  });

  test('rejects a bad page number', async () => {
    const { auth } = await makeUser();
    await request(app).get('/auditionposts?page=0').set('Authorization', auth).expect(400);
  });

  test('treats search text literally', async () => {
    const { auth } = await makeUser();
    await request(app).get('/auditionposts/search?search=(a%2B)%2B%24').set('Authorization', auth).expect(200);
  });

  test('ignores mongo operators in query strings', async () => {
    const { id, auth } = await makeUser({ role: 'PRO_DIRECTOR' });
    await makeAudition(id);
    const res = await request(app).get('/auditionposts?author[$ne]=x').set('Authorization', auth);
    expect(res.status).not.toBe(500);
  });
});
