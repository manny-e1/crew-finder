import { Router } from 'express';
import {
  httpAddProjectMember,
  httpAttachAuditionPost,
  httpCreateProject,
  httpDeleteProject,
  httpDeleteProjectMember,
  httpDetachAuditionPost,
  httpGetProject,
  httpGetProjectRoster,
  httpGetProjectSummary,
  httpGetProjects,
  httpUpdateProject,
} from '../controllers/project/project.controllers.js';
import { isDirectorOrProducer } from '../middlewares/elevatedRole.js';
import { errorCatcher } from '../middlewares/error.js';
import { isAuthenticated } from '../middlewares/isAuthenticated.js';
import {
  validateProject,
  validateProjectMember,
  validateProjectUpdate,
} from '../validation/project/project.validate.js';

const router = Router();

router
  .route('/')
  .post(
    validateProject,
    errorCatcher(isAuthenticated),
    errorCatcher(isDirectorOrProducer),
    errorCatcher(httpCreateProject)
  )
  .get(errorCatcher(isAuthenticated), errorCatcher(httpGetProjects));

router
  .route('/:id')
  .get(errorCatcher(isAuthenticated), errorCatcher(httpGetProject))
  .put(validateProjectUpdate, errorCatcher(isAuthenticated), errorCatcher(httpUpdateProject))
  .delete(errorCatcher(isAuthenticated), errorCatcher(httpDeleteProject));

router
  .route('/:id/summary')
  .get(errorCatcher(isAuthenticated), errorCatcher(httpGetProjectSummary));

router
  .route('/:id/auditionposts/:postId')
  .put(errorCatcher(isAuthenticated), errorCatcher(httpAttachAuditionPost))
  .delete(errorCatcher(isAuthenticated), errorCatcher(httpDetachAuditionPost));

router
  .route('/:id/roster')
  .get(errorCatcher(isAuthenticated), errorCatcher(httpGetProjectRoster));

router
  .route('/:id/members')
  .post(validateProjectMember, errorCatcher(isAuthenticated), errorCatcher(httpAddProjectMember));

router
  .route('/:id/members/:memberId')
  .delete(errorCatcher(isAuthenticated), errorCatcher(httpDeleteProjectMember));

export default router;
