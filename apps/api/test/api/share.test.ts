import request from 'supertest';
import app from '../../src/app.js';
import { randomUUID } from 'crypto';
import { escapeHtml } from '../../src/utils/escapeHtml.js';
import { clearDatabase, makeAudition, makeUser } from '../fixtures.js';

const savedEnv = { ...process.env };

beforeEach(async () => {
  await clearDatabase();
  process.env.WEB_APP_URL = 'https://crewfinder.test';
  process.env.PUBLIC_API_URL = 'https://api.crewfinder.test';
  delete process.env.OG_DEFAULT_IMAGE_URL;
});

afterAll(() => {
  process.env = savedEnv;
});

test('escapeHtml escapes every HTML-significant character', () => {
  expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
    '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;'
  );
  expect(escapeHtml(undefined)).toBe('');
});

test('an audition share page carries Open Graph tags and redirects to the public page', async () => {
  const { id } = await makeUser({ role: 'PRO_DIRECTOR', avatar: 'https://img.test/a.jpg' });
  const post = await makeAudition(id, { text: 'x'.repeat(400) });

  const res = await request(app).get(`/share/auditions/${post._id}`).expect(200);

  expect(res.headers['content-type']).toMatch(/text\/html/);
  const html = res.text;
  const shareUrl = `https://api.crewfinder.test/share/auditions/${post._id}`;
  const target = `https://crewfinder.test/public/auditions/${post._id}`;
  expect(html).toContain(`<meta property="og:title" content="${post.title}" />`);
  expect(html).toContain(`<meta property="og:description" content="${'x'.repeat(199)}…" />`);
  expect(html).toContain('<meta property="og:image" content="https://img.test/a.jpg" />');
  expect(html).toContain(`<meta property="og:url" content="${shareUrl}" />`);
  expect(html).toContain(`<link rel="canonical" href="${shareUrl}" />`);
  expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
  expect(html).toContain(`<meta http-equiv="refresh" content="0; url=${target}" />`);
});

test('a talent share page falls back to the default image, or omits it', async () => {
  const { id, user } = await makeUser({ bio: 'Cinematographer from Bahir Dar.' });

  let res = await request(app).get(`/share/talents/${id}`).expect(200);
  expect(res.text).toContain(`<meta property="og:title" content="${user.fullName}" />`);
  expect(res.text).toContain('content="Cinematographer from Bahir Dar."');
  expect(res.text).not.toContain('og:image');
  expect(res.text).toContain('<meta name="twitter:card" content="summary" />');

  process.env.OG_DEFAULT_IMAGE_URL = 'https://img.test/default.png';
  res = await request(app).get(`/share/talents/${id}`).expect(200);
  expect(res.text).toContain('<meta property="og:image" content="https://img.test/default.png" />');
});

test('the base URL falls back to the request host', async () => {
  delete process.env.PUBLIC_API_URL;
  const { id } = await makeUser();
  const res = await request(app).get(`/share/talents/${id}`).set('Host', 'api.example.test').expect(200);
  expect(res.text).toContain(`href="http://api.example.test/share/talents/${id}"`);
});

test('a hostile title comes out escaped', async () => {
  const { id } = await makeUser({ role: 'PRO_DIRECTOR' });
  const post = await makeAudition(id, {
    title: '<script>alert(1)</script>"',
    text: '"><img src=x onerror=alert(1)>',
  });

  const res = await request(app).get(`/share/auditions/${post._id}`).expect(200);

  expect(res.text).not.toContain('<script>');
  expect(res.text).not.toContain('<img');
  expect(res.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;&quot;');
  expect(res.text).toContain('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;');
});

test('a missing post or inactive user gives 404', async () => {
  const inactive = await makeUser({ isActive: false });
  await request(app).get(`/share/auditions/${randomUUID()}`).expect(404);
  await request(app).get('/share/auditions/bad-id').expect(404);
  await request(app).get(`/share/talents/${inactive.id}`).expect(404);
});
