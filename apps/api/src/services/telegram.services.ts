import crypto from 'crypto';
import { and, eq, gt, lte, ne, or, sql } from 'drizzle-orm';
import type {
  TelegramLinkTokenDto,
  TelegramStatusDto,
} from '@crew-finder/contracts';
import { db } from '../db/index.js';
import { auditionPosts, telegramLinkTokens, telegramLinks, users } from '../db/schema.js';
import { isId } from '../db/shape.js';
import { on } from '../events.js';
import { ErrorResponse } from '../utils/errorResponse.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { hashToken } from '../utils/generateToken.js';
import { scanPost } from './scamSignals.js';
import { excerpt, shareUrlFor } from './share.services.js';

export type TelegramResponse = { ok: boolean; status: number; description?: string };
export type TelegramSender = (
  method: string,
  body: Record<string, unknown>
) => Promise<TelegramResponse>;

type TelegramUpdate = {
  message?: {
    text?: string;
    chat?: { id?: number | string; type?: string };
  };
};

export const TELEGRAM_UNAVAILABLE = 'Telegram alerts are not set up on this server';

const LINK_TOKEN_TTL_MS = 15 * 60 * 1000;
const MAX_RECIPIENTS = 500;
const SEND_TIMEOUT_MS = 5000;

async function fetchSender(method: string, body: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('Telegram is not configured');
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
  };
  return {
    ok: response.ok && data.ok !== false,
    status: response.status,
    description: data.description,
  };
}

let sender: TelegramSender = fetchSender;

export function setTelegramSender(fn: TelegramSender | null) {
  sender = fn ?? fetchSender;
}

export function isTelegramConfigured() {
  return Boolean(
    process.env.TELEGRAM_BOT_TOKEN &&
      process.env.TELEGRAM_BOT_USERNAME &&
      process.env.TELEGRAM_WEBHOOK_SECRET
  );
}

function assertConfigured() {
  if (!isTelegramConfigured()) {
    throw new ErrorResponse(TELEGRAM_UNAVAILABLE, 503);
  }
}

async function sendMessage(
  chatId: string,
  text: string,
  extra: Record<string, unknown> = {}
) {
  try {
    const result = await sender('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...extra,
    });
    if (result.status === 403) {
      await db.delete(telegramLinks).where(eq(telegramLinks.chatId, chatId));
      return false;
    }
    if (!result.ok) {
      console.error(`Telegram sendMessage failed (${result.status}):`, result.description);
    }
    return result.ok;
  } catch (error) {
    console.error('Telegram sendMessage failed:', error);
    return false;
  }
}

async function getTelegramStatus(userId: string): Promise<TelegramStatusDto> {
  const configured = isTelegramConfigured();
  const [link] = await db
    .select({ _id: telegramLinks._id })
    .from(telegramLinks)
    .where(eq(telegramLinks.user, userId))
    .limit(1);
  const linked = Boolean(link);
  return configured
    ? { configured, linked, botUsername: process.env.TELEGRAM_BOT_USERNAME }
    : { configured, linked };
}

async function createLinkToken(userId: string): Promise<TelegramLinkTokenDto> {
  assertConfigured();
  const token = crypto.randomBytes(16).toString('hex');
  await db.transaction(async (tx) => {
    await tx
      .delete(telegramLinkTokens)
      .where(or(eq(telegramLinkTokens.user, userId), lte(telegramLinkTokens.expiresAt, sql`now()`)));
    await tx.insert(telegramLinkTokens).values({
      user: userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + LINK_TOKEN_TTL_MS),
    });
  });
  return { url: `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${token}` };
}

async function unlinkTelegram(userId: string) {
  await db.delete(telegramLinks).where(eq(telegramLinks.user, userId));
}

function verifyWebhookSecret(header: unknown) {
  assertConfigured();
  const expected = Buffer.from(process.env.TELEGRAM_WEBHOOK_SECRET!);
  const received = Buffer.from(typeof header === 'string' ? header : '');
  if (
    expected.length !== received.length ||
    !crypto.timingSafeEqual(expected, received)
  ) {
    throw new ErrorResponse('Forbidden', 403);
  }
}

async function linkChat(token: string, chatId: string) {
  return db.transaction(async (tx) => {
    const [record] = await tx
      .delete(telegramLinkTokens)
      .where(
        and(
          eq(telegramLinkTokens.tokenHash, hashToken(token)),
          gt(telegramLinkTokens.expiresAt, sql`now()`)
        )
      )
      .returning({ user: telegramLinkTokens.user });
    if (!record) return false;
    const [user] = await tx
      .select({ _id: users._id })
      .from(users)
      .where(and(eq(users._id, record.user), eq(users.isActive, true)))
      .limit(1);
    if (!user) return false;
    await tx
      .delete(telegramLinks)
      .where(or(eq(telegramLinks.user, record.user), eq(telegramLinks.chatId, chatId)));
    await tx.insert(telegramLinks).values({ user: record.user, chatId, linkedAt: new Date() });
    return true;
  });
}

async function handleTelegramUpdate(update: TelegramUpdate) {
  const message = update?.message;
  const chatId = message?.chat?.id;
  const text = typeof message?.text === 'string' ? message.text.trim() : '';
  if (chatId === undefined || message?.chat?.type !== 'private' || !text) return;
  const chat = String(chatId);
  const [command, argument] = text.split(/\s+/);
  const name = command.split('@')[0].toLowerCase();

  if (name === '/start' && argument) {
    const linked = /^[a-f\d]{32}$/i.test(argument) && (await linkChat(argument, chat));
    await sendMessage(
      chat,
      linked
        ? 'Connected. New auditions that match your profile will arrive here. Send /stop to turn alerts off.'
        : 'This link has expired or was already used. Open your Crew Finder profile and press "Connect Telegram" again.'
    );
    return;
  }
  if (name === '/start') {
    await sendMessage(
      chat,
      'Open your Crew Finder profile and press "Connect Telegram" to get audition alerts here.'
    );
    return;
  }
  if (name === '/stop') {
    await db.delete(telegramLinks).where(eq(telegramLinks.chatId, chat));
    await sendMessage(
      chat,
      'Alerts are off. Connect again from your Crew Finder profile whenever you like.'
    );
  }
}

// Linked, active users whose talent, gender and region match the post, excluding the author.
async function findRecipients(post: { _id: string; region: string }) {
  const postRegion = post.region.trim().toLowerCase();
  if (!postRegion) return [];
  const userRegion = sql`lower(trim(coalesce(${users.addressRegion}, '')))`;
  return db
    .select({ chatId: telegramLinks.chatId })
    .from(telegramLinks)
    .innerJoin(users, eq(users._id, telegramLinks.user))
    .innerJoin(auditionPosts, eq(auditionPosts._id, post._id))
    .where(
      and(
        ne(telegramLinks.user, auditionPosts.author),
        eq(users.isActive, true),
        sql`${users.gender} = any(${auditionPosts.gender})`,
        sql`(${users.talent} = any(${auditionPosts.talents}) or ${users.otherTalents} && ${auditionPosts.talents})`,
        sql`length(${userRegion}) > 0`,
        sql`(strpos(${postRegion}::text, ${userRegion}) > 0 or strpos(${userRegion}, ${postRegion}::text) > 0)`
      )
    )
    .limit(MAX_RECIPIENTS);
}

function auditionMessage(post: {
  title: string;
  text: string;
  talents: string[];
  region: string;
}) {
  return [
    `<b>New audition: ${escapeHtml(post.title)}</b>`,
    `Talents: ${escapeHtml(post.talents.join(', '))}`,
    `Region: ${escapeHtml(post.region)}`,
    '',
    escapeHtml(excerpt(post.text, 300)),
  ].join('\n');
}

export async function notifyMatchingUsers(auditionPostId: string) {
  if (!isTelegramConfigured()) return 0;
  if (!isId(auditionPostId)) return 0;
  const [post] = await db
    .select()
    .from(auditionPosts)
    .where(eq(auditionPosts._id, auditionPostId))
    .limit(1);
  if (!post) return 0;
  if (scanPost(post).some((signal) => signal.severity === 'high')) return 0;
  const recipients = await findRecipients(post);
  const text = auditionMessage(post);
  const replyMarkup = {
    inline_keyboard: [
      [{ text: 'View audition', url: shareUrlFor('auditions', post._id) }],
    ],
  };
  let delivered = 0;
  for (const { chatId } of recipients) {
    if (await sendMessage(chatId, text, { reply_markup: replyMarkup })) delivered += 1;
  }
  return delivered;
}

on('auditionPost.created', ({ auditionPostId }) => {
  if (!isTelegramConfigured()) return;
  void notifyMatchingUsers(auditionPostId).catch((error) => {
    console.error('Telegram audition alerts failed:', error);
  });
});

export {
  createLinkToken,
  getTelegramStatus,
  handleTelegramUpdate,
  unlinkTelegram,
  verifyWebhookSecret,
};
