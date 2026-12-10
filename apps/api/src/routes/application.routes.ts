import { Router } from 'express';
import { httpCreateApplication, httpDeleteApplication, httpDeleteApplications, httpGetApplication, httpGetApplications, httpGetAuditionPostApplications, httpMoveApplication, httpUpdateApplication } from '../controllers/application/application.controllers.js';
import { errorCatcher } from '../middlewares/error.js';
import { isAuthenticated } from '../middlewares/isAuthenticated.js';
import validateApplicationLetter from '../validation/application/application.validate.js';
import { isAdmin } from '../middlewares/elevatedRole.js';

const router = Router();

router.route('/')
        .post(
            validateApplicationLetter,
            errorCatcher(isAuthenticated),
            errorCatcher(httpCreateApplication)
        )
        .get(
            errorCatcher(isAuthenticated),
            errorCatcher(httpGetApplications)
        )
        .delete(
            errorCatcher(isAuthenticated),
            errorCatcher(isAdmin),
            errorCatcher(httpDeleteApplications)
        );

router.route('/:id')
        .get(
            errorCatcher(isAuthenticated),
            errorCatcher(httpGetApplication)
        )
        .put(
            errorCatcher(isAuthenticated),
            errorCatcher(httpUpdateApplication)
        )
        .delete(
            errorCatcher(isAuthenticated),
            errorCatcher(httpDeleteApplication)
        );
router.route('/:id/status')
        .patch(
            errorCatcher(isAuthenticated),
            errorCatcher(httpMoveApplication)
        );
router.route('/audition/:auditionPostId')
        .get(
            errorCatcher(isAuthenticated),
            errorCatcher(httpGetAuditionPostApplications)
        )

export default router;
