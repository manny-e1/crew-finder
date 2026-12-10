# Public pages and Telegram alerts

## What it adds

- Public, read-only pages in the web app:
  - `/public/auditions/:id`
  - `/public/talents/:id` (active non-admin users only)
- Share links served by the API at `/share/auditions/:id` and `/share/talents/:id`.
  - These pages carry Open Graph and Twitter tags, so Telegram, Facebook and WhatsApp show a preview card.
  - People who open the link are sent on to the public page in the web app.
  - The `/share/...` URL is the one to share. The Share button copies it.
- Telegram alerts: users connect Telegram from their profile, and the bot messages them when a new audition matches their talent, gender and region.

## Environment

All of these go in the API's environment (`apps/api/.env` or the host's settings).

| Variable | Purpose |
|---|---|
| `WEB_APP_URL` | The web app's origin. Share pages redirect here. |
| `PUBLIC_API_URL` | The API's public origin, for example `https://api.crewfinder.et`. Used for share URLs and the "View audition" button in alerts. Without it, share pages use the request host, and alerts link straight to the web app's public page. Set it in production: behind a proxy the request host may be internal or plain `http`. |
| `OG_DEFAULT_IMAGE_URL` | Preview image used when the author or talent has no avatar. Optional; with neither, the preview has no image. |
| `TELEGRAM_BOT_TOKEN` | Bot token from BotFather. |
| `TELEGRAM_BOT_USERNAME` | The bot's username, without `@`. |
| `TELEGRAM_WEBHOOK_SECRET` | A random string that Telegram sends back with every update. |

Telegram is switched on only when all three `TELEGRAM_*` values are set. Without them:

- `GET /telegram/status` reports `configured: false`, and the profile hides the Telegram panel.
- `POST /telegram/link-token` and `POST /telegram/webhook` return `503`.
- New posts send no alerts.

The web app needs only `VITE_API_URL`, which it already uses. Share links are built from it.

## Creating the bot

1. In Telegram, open a chat with `@BotFather` and send `/newbot`.
2. Choose a display name, for example `Crew Finder`, and a username ending in `bot`, for example `crew_finder_alerts_bot`.
3. BotFather replies with a token like `123456789:AA...`. Put it in `TELEGRAM_BOT_TOKEN`, and the username in `TELEGRAM_BOT_USERNAME`.
4. Optional: send `/setdescription` and `/setuserpic` to BotFather, and `/setcommands` with:
   ```
   start - Connect your Crew Finder account
   stop - Turn off audition alerts
   ```

## Registering the webhook

Generate a secret. Telegram allows 1 to 256 characters from `A-Z`, `a-z`, `0-9`, `_` and `-`:

```bash
openssl rand -hex 32
```

Put the value in `TELEGRAM_WEBHOOK_SECRET`, deploy the API, then register the webhook. The URL must be public HTTPS:

```bash
curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  -H "Content-Type: application/json" \
  -d "{\"url\":\"${PUBLIC_API_URL}/telegram/webhook\",\"secret_token\":\"${TELEGRAM_WEBHOOK_SECRET}\",\"allowed_updates\":[\"message\"],\"drop_pending_updates\":true}"
```

Telegram should reply `{"ok":true,"result":true,"description":"Webhook was set"}`. To check it:

```bash
curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getWebhookInfo"
```

To remove it:

```bash
curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/deleteWebhook"
```

If you change `TELEGRAM_WEBHOOK_SECRET`, run `setWebhook` again with the new value, or every update will get `403`.

For local testing, expose the API over HTTPS with a tunnel (for example `cloudflared tunnel --url http://localhost:5000`), and use the tunnel's URL as `PUBLIC_API_URL` in the command above.

## How linking works

1. The user presses **Connect Telegram** on their profile.
2. The API makes a one-time token: 32 hex characters, stored only as a sha256 hash, valid for 15 minutes. Asking again replaces any earlier token.
3. The browser opens `https://t.me/<bot>?start=<token>`. The user presses **Start** in Telegram.
4. Telegram sends `/start <token>` to the webhook. If the token is valid, the private chat is linked to the account and the token is deleted.

Other commands:

- A bare `/start` replies with instructions.
- `/stop` unlinks the chat.
- **Disconnect Telegram** on the profile also unlinks it.

Only private chats are handled. Group messages are ignored.

## Alerts

When an audition post is created, the API sends a message to each linked, active user, other than the author, when:

- one of the user's talents is among the post's talents,
- the user's gender is among the post's genders, and
- the user's region and the post's region contain one another, ignoring case.

Alerts go to at most 500 users per post, one message at a time, with a 5 second timeout each. They run after the post is saved, so a slow or failing Telegram API never delays or fails post creation. If Telegram answers `403`, the user has blocked the bot, so their link is removed.
