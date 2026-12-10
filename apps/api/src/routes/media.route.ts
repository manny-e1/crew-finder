import { Router } from 'express';
import {
  httpDeleteMedia,
  httpDeleteSelfTape,
  httpGetSelfTape,
  httpGetSelfTapeIds,
  httpGetUserMedia,
  httpPostReel,
  httpPostVoiceSample,
  httpPutSelfTape,
} from '../controllers/media/media.controllers.js';
import { errorCatcher } from '../middlewares/error.js';
import { isAuthenticated } from '../middlewares/isAuthenticated.js';
import { assertCanUploadSelfTape } from '../services/media.services.js';
import { receiveMedia } from '../utils/uploadMedia.js';

const router = Router();

router.get('/users/:userId', errorCatcher(httpGetUserMedia));

router.post(
  '/reels',
  errorCatcher(isAuthenticated),
  receiveMedia('video'),
  errorCatcher(httpPostReel)
);
router.post(
  '/voice-samples',
  errorCatcher(isAuthenticated),
  receiveMedia('audio'),
  errorCatcher(httpPostVoiceSample)
);

router.get(
  '/auditions/:auditionPostId/self-tapes',
  errorCatcher(isAuthenticated),
  errorCatcher(httpGetSelfTapeIds)
);

router
  .route('/applications/:applicationId/self-tape')
  .get(errorCatcher(isAuthenticated), errorCatcher(httpGetSelfTape))
  .put(
    errorCatcher(isAuthenticated),
    errorCatcher(async (req, res, next) => {
      await assertCanUploadSelfTape(String(req.params.applicationId), req.user);
      next();
    }),
    receiveMedia('video'),
    errorCatcher(httpPutSelfTape)
  )
  .delete(errorCatcher(isAuthenticated), errorCatcher(httpDeleteSelfTape));

router.delete('/:id', errorCatcher(isAuthenticated), errorCatcher(httpDeleteMedia));

export default router;
