import type { Request, Response } from 'express';
import {
  addUserMedia,
  deleteMedia,
  deleteSelfTape,
  getSelfTape,
  getSelfTapeApplicationIds,
  getUserMedia,
  putSelfTape,
} from '../../services/media.services.js';

async function httpGetUserMedia(req: Request, res: Response) {
  res.status(200).json(await getUserMedia(String(req.params.userId)));
}

async function httpPostReel(req: Request, res: Response) {
  res
    .status(201)
    .json(await addUserMedia(req.user._id, 'REEL', res.locals.media, req.body?.title));
}

async function httpPostVoiceSample(req: Request, res: Response) {
  res
    .status(201)
    .json(await addUserMedia(req.user._id, 'VOICE', res.locals.media, req.body?.title));
}

async function httpDeleteMedia(req: Request, res: Response) {
  await deleteMedia(String(req.params.id), req.user);
  res.status(200).json({ message: 'Success' });
}

async function httpGetSelfTape(req: Request, res: Response) {
  res.status(200).json(await getSelfTape(String(req.params.applicationId), req.user));
}

async function httpGetSelfTapeIds(req: Request, res: Response) {
  res
    .status(200)
    .json(await getSelfTapeApplicationIds(String(req.params.auditionPostId), req.user));
}

async function httpPutSelfTape(req: Request, res: Response) {
  res
    .status(200)
    .json(
      await putSelfTape(
        String(req.params.applicationId),
        req.user,
        res.locals.media,
        req.body?.title
      )
    );
}

async function httpDeleteSelfTape(req: Request, res: Response) {
  await deleteSelfTape(String(req.params.applicationId), req.user);
  res.status(200).json({ message: 'Success' });
}

export {
  httpGetUserMedia,
  httpPostReel,
  httpPostVoiceSample,
  httpDeleteMedia,
  httpGetSelfTape,
  httpGetSelfTapeIds,
  httpPutSelfTape,
  httpDeleteSelfTape,
};
