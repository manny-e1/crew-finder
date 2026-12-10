import request from 'supertest';
import app from '../../src/app.js';
import { makeAudition, makeUser } from '../fixtures.js';

const letter = 'I have five years of stage experience and would love to audition.';

export const projectBody = { title: 'Tizita short film', type: 'FILM', description: 'A short drama.' };

export async function makeDirector() {
  return makeUser({ role: 'PRO_DIRECTOR' });
}

export async function createProject(auth: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/projects')
    .set('Authorization', auth)
    .send({ ...projectBody, ...overrides })
    .expect(201);
  return res.body._id as string;
}

export function attach(projectId: string, postId: string, auth: string) {
  return request(app)
    .put(`/projects/${projectId}/auditionposts/${postId}`)
    .set('Authorization', auth);
}

export function moveApplication(id: string, auth: string, status: string) {
  return request(app)
    .patch(`/applications/${id}/status`)
    .set('Authorization', auth)
    .send({ status });
}

export async function applyAndBook(postId: string, directorAuth: string) {
  const applicant = await makeUser();
  const res = await request(app)
    .post('/applications')
    .set('Authorization', applicant.auth)
    .send({ auditionPostId: postId, applicationLetter: letter })
    .expect(201);
  const applicationId: string = res.body._id;
  for (const status of ['SHORTLISTED', 'OFFERED', 'BOOKED']) {
    await moveApplication(applicationId, directorAuth, status).expect(200);
  }
  return { applicant, applicationId };
}

export function getRoster(projectId: string, auth: string) {
  return request(app).get(`/projects/${projectId}/roster`).set('Authorization', auth);
}

export { makeAudition };
