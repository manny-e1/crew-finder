const TELEGRAM_ENV = {
  TELEGRAM_BOT_TOKEN: '123456:test-token',
  TELEGRAM_BOT_USERNAME: 'crew_finder_test_bot',
  TELEGRAM_WEBHOOK_SECRET: 'webhook-secret',
};

export function setTelegramEnv() {
  Object.assign(process.env, TELEGRAM_ENV);
}

export function clearTelegramEnv() {
  for (const key of Object.keys(TELEGRAM_ENV)) delete process.env[key];
}

export const webhookSecret = TELEGRAM_ENV.TELEGRAM_WEBHOOK_SECRET;

export async function waitFor(check: () => boolean | Promise<boolean>, timeoutMs = 2000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('Timed out waiting for condition');
}

export function startUpdate(chatId: number, text: string) {
  return { update_id: chatId, message: { message_id: 1, text, chat: { id: chatId, type: 'private' } } };
}
