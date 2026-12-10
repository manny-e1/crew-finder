import { Router } from 'express';
import {
  httpCreateVerificationRequest,
  httpGetMyVerificationRequest,
  httpGetVerificationRequests,
  httpReviewVerificationRequest,
  httpRevokeBadge,
} from '../controllers/verification/verification.controllers.js';
import { isAdmin } from '../middlewares/elevatedRole.js';
import { errorCatcher } from '../middlewares/error.js';
import { isAuthenticated } from '../middlewares/isAuthenticated.js';

const router = Router();

router
  .route('/')
  .post(errorCatcher(isAuthenticated), errorCatcher(httpCreateVerificationRequest))
  .get(errorCatcher(isAuthenticated), errorCatcher(isAdmin), errorCatcher(httpGetVerificationRequests));
router.get('/mine', errorCatcher(isAuthenticated), errorCatcher(httpGetMyVerificationRequest));
router.put(
  '/:id/review',
  errorCatcher(isAuthenticated),
  errorCatcher(isAdmin),
  errorCatcher(httpReviewVerificationRequest)
);
router.delete(
  '/users/:userId/badge',
  errorCatcher(isAuthenticated),
  errorCatcher(isAdmin),
  errorCatcher(httpRevokeBadge)
);

export default router;
