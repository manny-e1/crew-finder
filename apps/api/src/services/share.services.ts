import { escapeHtml } from '../utils/escapeHtml.js';
import {
  getPublicAuditionPost,
  getPublicTalent,
} from './public.services.js';

type ShareKind = 'auditions' | 'talents';

type SharePage = {
  title: string;
  description: string;
  image?: string;
  shareUrl: string;
  targetUrl: string;
  type: string;
};

function trimSlash(url: string) {
  return url.replace(/\/+$/, '');
}

function webAppUrl() {
  return trimSlash(process.env.WEB_APP_URL || 'http://localhost:5173');
}

function apiBaseUrl(requestOrigin?: string) {
  return trimSlash(process.env.PUBLIC_API_URL || requestOrigin || '');
}

function shareUrlFor(kind: ShareKind, id: string, requestOrigin?: string) {
  const base = apiBaseUrl(requestOrigin);
  if (!base) return `${webAppUrl()}/public/${kind}/${id}`;
  return `${base}/share/${kind}/${id}`;
}

function excerpt(text: string | undefined, length = 200) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > length ? `${clean.slice(0, length - 1)}…` : clean;
}

function renderSharePage(page: SharePage) {
  const image = page.image || process.env.OG_DEFAULT_IMAGE_URL || '';
  const card = image ? 'summary_large_image' : 'summary';
  const imageTags = image
    ? `
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(page.title)} | Crew Finder</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <link rel="canonical" href="${escapeHtml(page.shareUrl)}" />
    <meta property="og:site_name" content="Crew Finder" />
    <meta property="og:type" content="${escapeHtml(page.type)}" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:url" content="${escapeHtml(page.shareUrl)}" />${imageTags}
    <meta name="twitter:card" content="${card}" />
    <meta name="twitter:title" content="${escapeHtml(page.title)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta http-equiv="refresh" content="0; url=${escapeHtml(page.targetUrl)}" />
  </head>
  <body>
    <p><a href="${escapeHtml(page.targetUrl)}">${escapeHtml(page.title)}</a></p>
  </body>
</html>`;
}

function renderNotFoundPage() {
  const home = webAppUrl();
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Not found | Crew Finder</title>
    <meta name="robots" content="noindex" />
  </head>
  <body>
    <p>This page is no longer available. <a href="${escapeHtml(home)}">Go to Crew Finder</a></p>
  </body>
</html>`;
}

async function getAuditionSharePage(id: string, requestOrigin?: string) {
  const post = await getPublicAuditionPost(id);
  return renderSharePage({
    title: post.title,
    description: excerpt(post.text),
    image: post.author.avatar,
    shareUrl: shareUrlFor('auditions', post._id, requestOrigin),
    targetUrl: `${webAppUrl()}/public/auditions/${post._id}`,
    type: 'article',
  });
}

async function getTalentSharePage(id: string, requestOrigin?: string) {
  const talent = await getPublicTalent(id);
  return renderSharePage({
    title: talent.fullName,
    description: excerpt(talent.bio),
    image: talent.avatar,
    shareUrl: shareUrlFor('talents', talent._id, requestOrigin),
    targetUrl: `${webAppUrl()}/public/talents/${talent._id}`,
    type: 'profile',
  });
}

export {
  excerpt,
  getAuditionSharePage,
  getTalentSharePage,
  renderNotFoundPage,
  shareUrlFor,
};
