import { Router } from 'express';
import { errorCatcher } from '../middlewares/error.js';
import { isAuthenticated } from '../middlewares/isAuthenticated.js';
import {
  httpCreateTelegramLinkToken,
  httpDeleteTelegramLink,
  httpGetTelegramStatus,
  httpTelegramWebhook,
} from '../controllers/telegram/telegram.controllers.js';

const router = Router();

router.get('/status', errorCatcher(isAuthenticated), errorCatcher(httpGetTelegramStatus));
router.post('/link-token', errorCatcher(isAuthenticated), errorCatcher(httpCreateTelegramLinkToken));
router.delete('/link', errorCatcher(isAuthenticated), errorCatcher(httpDeleteTelegramLink));
router.post('/webhook', errorCatcher(httpTelegramWebhook));

export default router;
