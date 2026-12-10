import type { Request, Response } from 'express';
import {
  getPublicAuditionPost,
  getPublicTalent,
} from '../../services/public.services.js';

async function httpGetPublicAuditionPost(req: Request<{ id: string }>, res: Response) {
  const post = await getPublicAuditionPost(req.params.id);
  res.set('Cache-Control', 'public, max-age=60');
  return res.status(200).json(post);
}

async function httpGetPublicTalent(req: Request<{ id: string }>, res: Response) {
  const talent = await getPublicTalent(req.params.id);
  res.set('Cache-Control', 'public, max-age=60');
  return res.status(200).json(talent);
}

export { httpGetPublicAuditionPost, httpGetPublicTalent };
