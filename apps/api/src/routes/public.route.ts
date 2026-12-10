import { Router } from 'express';
import { errorCatcher } from '../middlewares/error.js';
import {
  httpGetPublicAuditionPost,
  httpGetPublicTalent,
} from '../controllers/public/public.controllers.js';

const router = Router();

router.get('/auditionposts/:id', errorCatcher(httpGetPublicAuditionPost));
router.get('/talents/:id', errorCatcher(httpGetPublicTalent));

export default router;
