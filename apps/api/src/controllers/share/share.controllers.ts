import type { Request, Response } from 'express';
import {
  getAuditionSharePage,
  getTalentSharePage,
  renderNotFoundPage,
} from '../../services/share.services.js';
import { ErrorResponse } from '../../utils/errorResponse.js';

function requestOrigin(req: Request) {
  return `${req.protocol}://${req.get('host')}`;
}

async function sendSharePage(res: Response, render: () => Promise<string>) {
  try {
    const html = await render();
    res.set('Cache-Control', 'public, max-age=300');
    return res.status(200).type('html').send(html);
  } catch (error) {
    if (error instanceof ErrorResponse && error.statusCode === 404) {
      return res.status(404).type('html').send(renderNotFoundPage());
    }
    throw error;
  }
}

async function httpGetAuditionSharePage(req: Request<{ id: string }>, res: Response) {
  return sendSharePage(res, () =>
    getAuditionSharePage(req.params.id, requestOrigin(req))
  );
}

async function httpGetTalentSharePage(req: Request<{ id: string }>, res: Response) {
  return sendSharePage(res, () =>
    getTalentSharePage(req.params.id, requestOrigin(req))
  );
}

export { httpGetAuditionSharePage, httpGetTalentSharePage };
