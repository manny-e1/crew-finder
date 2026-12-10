import { Router } from 'express';
import { errorCatcher } from '../middlewares/error.js';
import {
  httpGetAuditionSharePage,
  httpGetTalentSharePage,
} from '../controllers/share/share.controllers.js';

const router = Router();

router.get('/auditions/:id', errorCatcher(httpGetAuditionSharePage));
router.get('/talents/:id', errorCatcher(httpGetTalentSharePage));

export default router;
