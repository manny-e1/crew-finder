import { Router } from 'express';
import { httpGetFlags, httpRescanFlags, httpReviewFlag } from '../controllers/flag/flag.controllers.js';
import { isAdmin } from '../middlewares/elevatedRole.js';
import { errorCatcher } from '../middlewares/error.js';
import { isAuthenticated } from '../middlewares/isAuthenticated.js';

const router = Router();

router.get('/', errorCatcher(isAuthenticated), errorCatcher(isAdmin), errorCatcher(httpGetFlags));
router.post('/rescan', errorCatcher(isAuthenticated), errorCatcher(isAdmin), errorCatcher(httpRescanFlags));
router.put('/:id/review', errorCatcher(isAuthenticated), errorCatcher(isAdmin), errorCatcher(httpReviewFlag));

export default router;
