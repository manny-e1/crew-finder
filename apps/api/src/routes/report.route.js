import { Router } from 'express';
import {
  httpDeleteReport,
  httpGetReportById,
  httpGetReports,
  httpReportUser,
  httpReviewReport,
} from '../controllers/report/report.controllers.js';
import { isAdmin } from '../middlewares/elevatedRole.js';
import { errorCatcher } from '../middlewares/error.js';
import { isAuthenticated } from '../middlewares/isAuthenticated..js';
const router = Router();

router
  .route('/')
  .post(errorCatcher(isAuthenticated), errorCatcher(httpReportUser))
  .get(
    errorCatcher(isAuthenticated),
    errorCatcher(isAdmin),
    errorCatcher(httpGetReports)
  );
router
  .route('/:id')
  .get(
    errorCatcher(isAuthenticated),
    errorCatcher(isAdmin),
    errorCatcher(httpGetReportById)
  )
  .delete(
    errorCatcher(isAuthenticated),
    errorCatcher(isAdmin),
    errorCatcher(httpDeleteReport)
  );
router
  .route('/:id/review')
  .put(
    errorCatcher(isAuthenticated),
    errorCatcher(isAdmin),
    errorCatcher(httpReviewReport)
  );
export default router;
