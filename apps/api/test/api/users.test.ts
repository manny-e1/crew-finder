import request from 'supertest';
import app from '../../src/app.js';
import { count, findById, tables } from '../helpers/db.js';
import { clearDatabase, makeUser, PASSWORD } from '../fixtures.js';

const signup = {
  fullName: 'New Person',
  username: 'newperson',
  email: 'new@test.com',
  password: PASSWORD,
  role: 'APPLICANT',
  talent: 'ACTOR',
  birthdate: '1995-01-01',
  gender: 'MALE',
  address: { country: 'Ethiopia', region: 'Addis Ababa' },
};

beforeEach(clearDatabase);

describe('signup', () => {
  test('rejects admin accounts', async () => {
    await request(app).post('/users').send({ ...signup, role: 'ADMIN' }).expect(403);
    expect(await count(tables.users)).toBe(0);
  });

  test('rejects missing required fields', async () => {
    const { birthdate, ...withoutBirthdate } = signup;
    await request(app).post('/users').send(withoutBirthdate).expect(400);
  });
});

describe('login', () => {
  test('returns a token for a confirmed user', async () => {
    const { user } = await makeUser();
    const res = await request(app)
      .post('/users/login')
      .send({ email: user.email, password: PASSWORD })
      .expect(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.fullName).toBe(user.fullName);
  });

  test('gives the same answer for a wrong password and an unknown email', async () => {
    const { user } = await makeUser();
    const wrong = await request(app).post('/users/login').send({ email: user.email, password: 'Nope123@x' });
    const unknown = await request(app).post('/users/login').send({ email: 'ghost@test.com', password: PASSWORD });
    expect(wrong.status).toBe(unknown.status);
    expect(wrong.body).toEqual(unknown.body);
  });

  test('refuses unconfirmed accounts', async () => {
    const { user } = await makeUser({ isActive: false });
    const res = await request(app).post('/users/login').send({ email: user.email, password: PASSWORD });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});

describe('profiles', () => {
  test('public profile hides password and tokens', async () => {
    const { id } = await makeUser({ phoneNumber: '251900000000' });
    const res = await request(app).get(`/users/${id}`).expect(200);
    expect(res.body.password).toBeUndefined();
    expect(res.body.email).toBeUndefined();
    expect(res.body.phoneNumber).toBeUndefined();
    expect(Object.keys(res.body).some((k) => /token/i.test(k))).toBe(false);
  });

  test('profile update ignores role and password', async () => {
    const { user, auth } = await makeUser();
    await request(app)
      .put('/users/update')
      .set('Authorization', auth)
      .send({ bio: 'Stage actor', role: 'ADMIN', isActive: false, password: 'x' })
      .expect(200);
    const saved = (await findById(tables.users, user._id))!;
    expect(saved.bio).toBe('Stage actor');
    expect(saved.role).toBe('APPLICANT');
    expect(saved.isActive).toBe(true);
    expect(saved.password).toBe(user.password);
  });
});

describe('deleting users', () => {
  test('needs a token', async () => {
    const { id } = await makeUser();
    await request(app).delete('/users').expect(401);
    await request(app).delete(`/users/${id}`).expect(401);
    expect(await count(tables.users)).toBe(1);
  });

  test('needs an admin', async () => {
    const { auth } = await makeUser();
    const { id: otherId } = await makeUser();
    await request(app).delete('/users').set('Authorization', auth).expect(403);
    await request(app).delete(`/users/${otherId}`).set('Authorization', auth).expect(403);
    expect(await count(tables.users)).toBe(2);
  });

  test('works for an admin', async () => {
    const { auth } = await makeUser({ role: 'ADMIN' });
    const { id } = await makeUser();
    await request(app).delete(`/users/${id}`).set('Authorization', auth).expect(200);
    expect(await findById(tables.users, id)).toBeNull();
  });
});
