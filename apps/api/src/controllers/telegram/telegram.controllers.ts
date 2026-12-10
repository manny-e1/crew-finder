import type { Request, Response } from 'express';
import {
  TELEGRAM_UNAVAILABLE,
  createLinkToken,
  isTelegramConfigured,
  getTelegramStatus,
  handleTelegramUpdate,
  unlinkTelegram,
  verifyWebhookSecret,
} from '../../services/telegram.services.js';

async function httpGetTelegramStatus(req: Request, res: Response) {
  return res.status(200).json(await getTelegramStatus(req.user._id.toString()));
}

async function httpCreateTelegramLinkToken(req: Request, res: Response) {
  if (!isTelegramConfigured()) return res.status(503).json({ message: TELEGRAM_UNAVAILABLE });
  return res.status(201).json(await createLinkToken(req.user._id.toString()));
}

async function httpDeleteTelegramLink(req: Request, res: Response) {
  await unlinkTelegram(req.user._id.toString());
  return res.status(204).end();
}

async function httpTelegramWebhook(req: Request, res: Response) {
  if (!isTelegramConfigured()) return res.status(503).json({ message: TELEGRAM_UNAVAILABLE });
  verifyWebhookSecret(req.get('X-Telegram-Bot-Api-Secret-Token'));
  try {
    await handleTelegramUpdate(req.body);
  } catch (error) {
    console.error('Telegram webhook update failed:', error);
  }
  return res.status(200).json({ ok: true });
}

export {
  httpCreateTelegramLinkToken,
  httpDeleteTelegramLink,
  httpGetTelegramStatus,
  httpTelegramWebhook,
};
