import { Router } from 'express';
import {
  httpForgotPassword,
  httpCreateUser,
  httpLoginUser,
  httpResetPassword,
  httpConfirmEmail,
} from '../controllers/user/auth.controllers.js';
import {
  httpDeleteUser,
  httpGetUser,
  httpDeleteUsers,
  httpGetUsers,
  httpUpdateSelf,
  httpGetAllUsers,
} from '../controllers/user/user.contollers.js';
import { isAdmin } from '../middlewares/elevatedRole.js';
import { errorCatcher } from '../middlewares/error.js';
import { isAuthenticated } from '../middlewares/isAuthenticated..js';
import upload from '../utils/uploadImage.js';
import validateUser from '../validation/user/user.validate.js';
const router = Router();

router
  .route('/')
  .post(validateUser, errorCatcher(httpCreateUser))
  .get(errorCatcher(isAuthenticated), errorCatcher(httpGetUsers))
  .delete(
    errorCatcher(isAuthenticated),
    errorCatcher(isAdmin),
    errorCatcher(httpDeleteUsers)
  );
router
  .route('/all')
  .get(
    errorCatcher(isAuthenticated),
    errorCatcher(isAdmin),
    errorCatcher(httpGetAllUsers)
  );
router
  .route('/update')
  .put(
    errorCatcher(isAuthenticated),
    errorCatcher(upload.fields([
      { name: 'avatar', maxCount: 1 },
      { name: 'showcasePics', maxCount: 10 },
    ])),
    errorCatcher(httpUpdateSelf)
  );
router.route('/login').post(errorCatcher(httpLoginUser));
router.route('/forgotpassword').post(errorCatcher(httpForgotPassword));
router.route('/passwordreset/:resetToken').put(errorCatcher(httpResetPassword));
router
  .route('/confirm-email/:confirmToken')
  .put(errorCatcher(httpConfirmEmail));
// router.route('/search').post(errorCatcher(getMatchingUsers));
router
  .route('/:id')
  .get(errorCatcher(httpGetUser))
  .delete(
    errorCatcher(isAuthenticated),
    errorCatcher(isAdmin),
    errorCatcher(httpDeleteUser)
  );

export default router;
