# Crew Finder: next five features

## Decisions taken

- Existing application statuses migrate `PENDING` → `APPLIED` and `APPROVED` → `SHORTLISTED`.
- Booking is director-driven: the director moves a card to `BOOKED`. Applicant accept/decline of an offer is not included.
- Every active non-admin profile gets a public page.
- Verification evidence is a note plus links only. No ID-document upload.
- The Amharic scam keyword list needs a native-speaker review before release.

## Waves and models

| Wave | Work | Branch | Model |
|---|---|---|---|
| 0 | Seams | `feature/seams` | Opus 5.5 |
| 1 | 1. Pipeline board | `feature/pipeline-board` | Opus 5.5 |
| 1 | 2. Public pages and Telegram | `feature/public-sharing` | Opus 5.5 |
| 1 | 3. Media reels and self-tapes | `feature/media-reels` | Sonnet 5.5 |
| 1 | 4. Verified badges and scam signals | `feature/trust-signals` | Sonnet 5.5 |
| 2 | 5. Project workspaces | `feature/project-workspaces` | Sonnet 5.5 |
| 3 | Integration follow-ups | `feature/integration-pass` | Sonnet 5.5 |

- Features 1–4 run in parallel after Wave 0. Feature 5 waits for feature 1, because it needs the `BOOKED` status and the `/auditions/:id/pipeline` route.
- Integration merge order: seams, 1, 4, 2, 3, 5, then the integration pass. Each branch merges the previous result and reruns `npm run typecheck && npm run build && npm test`.
- Wave 3 items:
  - The Telegram notifier skips posts that have an open high-severity flag.
  - The pipeline card shows a self-tape indicator.
  - The public audition page shows the project title.

---

## 1. Shared rules (every implementer)

### 1.1 Constraints

- Work on branch `feature/<name>` as in the table.
- Commit messages are one line, lowercase, with no body. Commit small, complete steps.
- No AI or Claude attribution anywhere: no `Co-Authored-By` trailers and no "generated with" lines, in commits, code or docs.
- No code comments, except one short line above a genuinely complex function.
- No package or framework version upgrades, and no new packages. Telegram uses Node's global `fetch`, drag-and-drop uses native HTML5 events, and video uses the installed `cloudinary` and `multer`.
- Do not edit `package.json`, lockfiles, `tsconfig.json`, `jest.config.cjs`, `.github/workflows/ci.yml`, README files or `.env.example` (Wave 0 is the only exception, for `.env.example`). Put operator notes in `docs/features/<name>.md`.
- Follow the existing API patterns:
  - ESM imports with a `.js` suffix.
  - Every route handler is wrapped in `errorCatcher(...)`.
  - Controllers are named `http<Verb><Thing>`.
  - Services throw `ErrorResponse(message, status)`.
  - Body fields are whitelisted before writing, as in `httpUpdateAuditionPost`.
- Import contracts only with `import type { ... } from '@crew-finder/contracts'`.
- There is no frontend test framework, and none should be added. Web work is done when typecheck and build pass and the manual checks in your section pass.

### 1.2 What Wave 0 puts on the base branch (frozen; signatures must not change)

**Contracts**
- New files `packages/contracts/{pipeline,sharing,media,trust,projects}.d.ts`, each starting as `export {};`.
- `index.d.ts` gains five lines: `export * from './pipeline.js';` and so on. Confirm this resolves in both apps with `npm run typecheck`; if `.js` fails, use extensionless specifiers.
- `Verification` becomes `'FAMOUS' | 'ENDORSED' | 'VERIFIED'`.
- `AuditionPostDto` gains `project?: string`.

**API**
- `apps/api/src/events.ts` exports:
  ```ts
  type AppEvents = {
    'auditionPost.created': { auditionPostId: string; authorId: string };
    'auditionPost.updated': { auditionPostId: string; authorId: string };
    'auditionPost.deleted': { auditionPostId: string; authorId: string };
  };
  export function on<K extends keyof AppEvents>(event: K, listener: (payload: AppEvents[K]) => void | Promise<void>): void;
  export function emit<K extends keyof AppEvents>(event: K, payload: AppEvents[K]): Promise<void>;
  ```
  `emit` awaits all listeners with `Promise.allSettled`, logs failures, and never throws.
- `auditionpost.controllers.ts` calls `await emit(...)` after a successful create, update and delete, before responding.
- Stub routers, each an empty `Router()`, mounted in `app.ts`:

  | Router | Mount | Owner |
  |---|---|---|
  | `public.route.ts` | `/public` | Feature 2 |
  | `share.route.ts` | `/share` | Feature 2 |
  | `telegram.route.ts` | `/telegram` | Feature 2 |
  | `media.route.ts` | `/media` | Feature 3 |
  | `verification.route.ts` | `/verifications` | Feature 4 |
  | `flag.route.ts` | `/flags` | Feature 4 |
  | `project.route.ts` | `/projects` | Feature 5 |

- `VERIFICATION` in `enums.constants.ts` gains `VERIFIED`.
- The `httpGetUser` projection gains `verification`.
- `.env.example` gains `PUBLIC_API_URL=`, `OG_DEFAULT_IMAGE_URL=`, `TELEGRAM_BOT_TOKEN=`, `TELEGRAM_BOT_USERNAME=` and `TELEGRAM_WEBHOOK_SECRET=`.

**Web**
- `apps/web/src/routes/{pipeline,sharing,media,trust,projects}.routes.tsx`, each `export default (queryClient: QueryClient): RouteObject[] => []`. `main.tsx` spreads all five into the router.
- The `Verification` enum in `enums/enums.ts` gains `VERIFIED`.
- Slot components, placed in their host pages. All return `null` in Wave 0 except `VerifiedBadge`, which is real.

  | Component | Props | Placed in | Owner |
  |---|---|---|---|
  | `components/trust/VerifiedBadge.tsx` | `{ verification?: Verification; className?: string }` | `Profile.tsx` beside the name; `AuditionPost.tsx` beside the author; replaces the inline `CheckBadgeIcon` logic in `ApplicationList.tsx`, `ApplicationDetail.tsx` and `UsersList.tsx` | 4 |
  | `components/trust/VerificationPanel.tsx` | `{ userId: string; isOwner: boolean }` | `Profile.tsx` | 4 |
  | `components/media/ProfileMedia.tsx` | `{ userId: string; isOwner: boolean }` | `Profile.tsx`, after the showcase section | 3 |
  | `components/media/ApplicationSelfTape.tsx` | `{ applicationId: string; canUpload: boolean }` | `ApplicationDetail.tsx` under the letter (`canUpload={false}`); `MyApplicationsPage.tsx` per row (`canUpload`) | 3 |
  | `components/sharing/ShareButton.tsx` | `{ kind: 'audition' \| 'talent'; id: string; title?: string }` | `AuditionPost.tsx`, `Profile.tsx` | 2 |
  | `components/sharing/TelegramLinkPanel.tsx` | none | `Profile.tsx`, owner only | 2 |
  | `components/projects/PostProject.tsx` | `{ auditionPostId: string; projectId?: string; isOwner: boolean }` | `AuditionPost.tsx` | 5 |

### 1.3 Hot-spot rules

- `packages/contracts/index.d.ts` is frozen after Wave 0. Add types only to your own `<feature>.d.ts`. The one exception is feature 1, which edits `ApplicationStatus`, `ApplicationStatusEventDto` and `UpdateApplicationRequest`.
- `apps/api/src/app.ts` and `apps/web/src/main.tsx` are frozen. Fill in your stub router and your `routes/<feature>.routes.tsx` instead.
- `user.mongoose.ts` is frozen. A feature that needs per-user data uses its own collection.
- `application.mongoose.ts` and the application controller, service and routes belong to feature 1 only.
- `auditionPost.mongoose.ts` belongs to feature 5 only, for one field.
- `auditionpost.controllers.ts` and `auditionpost.services.ts` are frozen. To react to posts, register `on('auditionPost.created', ...)` at the top level of your service file, which your router imports.
- `uploadImage.ts` is frozen. Feature 3 creates `uploadMedia.ts`.
- `test/fixtures.ts` is frozen. Put helpers in `apps/api/test/helpers/<feature>.ts`.
- `Profile.tsx` and `AuditionPost.tsx`: do not edit them; implement your slot component. Feature 1 may edit the counts lines in `AuditionPost.tsx` only.
- `ApplicationDetail.tsx`, `ApplicationList.tsx`, `MyApplicationsPage.tsx` and `AuditionPostDetailPage.tsx` are edited by feature 1, which must keep every slot element and its props intact.
- Single-owner files:
  - `AdminPage.tsx`: feature 4.
  - `Header.tsx`: feature 5.
  - `Apply.tsx`: feature 3.
  - `Authenticated.tsx`, `Login.tsx` and `index.html`: feature 2.
- If you believe you must touch a frozen file, stop and report it.

### 1.4 Tests and missing config

- Tests go in `apps/api/test/api/<name>.test.ts`. Each starts with `beforeEach(clearDatabase)` and uses `makeUser` / `makeAudition` from `test/fixtures.ts`.
- Tests may depend only on `MONGO_DB_TEST`: no network calls, and no Telegram or Cloudinary credentials. External clients are swapped out through an exported setter.
- When external config is missing:
  - The API still boots and unrelated routes keep working.
  - The affected endpoints return `503` with a clear message.
  - The web hides the affected control.

---

## 2. Wave 0: seams (`feature/seams`)

**Scope:** exactly section 1.2.

**Creates**
- The five contract files.
- `apps/api/src/events.ts`.
- The seven stub routers.
- The five web route files.
- The seven slot components.
- `apps/api/test/api/events.test.ts`.

**Modifies**
- `packages/contracts/index.d.ts`.
- API: `app.ts`, `constants/enums.constants.ts`, `controllers/auditionPost/auditionpost.controllers.ts`, `controllers/user/user.contollers.ts`, `.env.example`.
- Web: `main.tsx`, `enums/enums.ts`, `pages/Profile.tsx`, `pages/MyApplicationsPage.tsx`, and `components/{AuditionPost,ApplicationList,ApplicationDetail,UsersList}.tsx`.

**Test:** creating a post awaits a registered listener, and a throwing listener does not fail the request.

**Done when** typecheck, build and the existing tests pass, and the app behaves exactly as before.

---

## 3. Feature 1: shortlists and pipeline board (`feature/pipeline-board`)

### Data model
- `STATUS` in `enums.constants.ts` becomes `APPLIED, SHORTLISTED, CALLBACK, OFFERED, BOOKED, REJECTED`.
- `application.mongoose.ts`:
  - Default status is `APPLIED`.
  - `statusHistory` entries gain an optional `note` (max 500 characters).
  - New index `{ auditionPostId: 1, applicationStatus: 1 }`.
- Idempotent migration `apps/api/src/scripts/migrateApplicationStatus.ts`: `PENDING` → `APPLIED` and `APPROVED` → `SHORTLISTED`, in both `applicationStatus` and `statusHistory.status`. Document how to run it in `docs/features/pipeline-board.md`.

### Transition rules
One function in `application.services.ts`, mirrored in web:
- The active stages are `APPLIED`, `SHORTLISTED`, `CALLBACK` and `OFFERED`. Any active stage can move to any other active stage or to `REJECTED`.
- `OFFERED` ↔ `BOOKED`.
- `REJECTED` can move to any active stage.
- Every other move returns `409`. Moving to the same status is a no-op `200`.
- Keep the existing optimistic filter on the current status, so concurrent moves return `409`.

### Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| PATCH | `/applications/:id/status` | post owner, admin | Body is `MoveApplicationRequest`. Returns the updated application with populated history. |
| GET | `/applications/audition/:auditionPostId` | post owner, admin | Add an optional `?status=` filter and populate the applicant's `avatar` and `verification`. |
| PUT | `/applications/:id` | unchanged | Status changes are validated by the new rules. |
| DELETE | `/applications/:id` | unchanged | An applicant may withdraw only while `APPLIED`. |

### Contracts
- In `index.d.ts`: `ApplicationStatus` gets the six values, and `ApplicationStatusEventDto` gains `note?: string`.
- In `pipeline.d.ts`:
  ```ts
  export interface MoveApplicationRequest { status: ApplicationStatus; note?: string }
  export type PipelineColumns = Record<ApplicationStatus, ApplicationDto[]>;
  ```

### Web
- Route `/auditions/:id/pipeline` in `routes/pipeline.routes.tsx`, wrapped in `Authenticated` and lazy-loaded.
- `pages/PipelineBoardPage.tsx` fetches the post and its applications and groups them by status. Non-owners are redirected to the post.
- `components/pipeline/`: `PipelineBoard.tsx`, `PipelineColumn.tsx`, `PipelineCard.tsx`, `StatusBadge.tsx`, and `pipeline.ts` (labels, colours, column order and allowed transitions).
- Moving cards:
  - Drag and drop uses native HTML5 events.
  - Each card also has a "Move to" select as the touch and keyboard path, listing only the allowed targets.
  - Moves are optimistic through React Query, with rollback and an inline error on `409`.
  - Clicking a card opens the existing `ApplicationDetail` modal.
- `services/applicationService.ts` gains `moveApplication`.
- Changes to existing web files:
  - `enums/enums.ts`: the `Status` values.
  - `ApplicationList.tsx`: uses `StatusBadge`.
  - `ApplicationDetail.tsx`: the approve/reject/reopen buttons are replaced by the move select and a note field.
  - `AuditionPost.tsx`: the approved/rejected counts become shortlisted/booked/rejected.
  - `MyApplicationsPage.tsx`: new labels, and withdraw only while `APPLIED`.
  - `AuditionPostDetailPage.tsx`: an "Open pipeline board" link for the owner.
  - `Admin/AdminApplicationsList.tsx`: new labels.

### Tests (`pipeline.test.ts`)
- A new application starts `APPLIED` with one history entry.
- The owner can walk an application from `APPLIED` to `BOOKED`, and the history records each step with `changedBy` and `note`.
- Illegal moves return `409`: `APPLIED` → `BOOKED`, and `BOOKED` → `REJECTED`.
- A rejected application can be reopened.
- The applicant and other directors get `403`; an admin is allowed.
- The applicant cannot withdraw after `SHORTLISTED`.
- `?status=` filters the list.
- The migration maps legacy values and is idempotent.

### Done when
- All tests pass, including the existing `applications.test.ts`.
- No `PENDING` or `APPROVED` remains in `apps/`.
- Manual check: drag a card, reload and see the status kept; an illegal drop snaps back with a message; the select works without dragging.
- Every slot element is still present.

---

## 4. Feature 2: public pages and Telegram alerts (`feature/public-sharing`)

Link-preview crawlers don't run JavaScript, so Open Graph tags are served by the API at `/share/...`, which redirects people to the SPA's public page. The `/share` URL is the link people share.

### Data model
New collections:
- `telegramLink.mongoose.ts`: `{ user (unique), chatId (string, unique), linkedAt }`.
- `telegramLinkToken.mongoose.ts`: `{ user, tokenHash, expiresAt }` with a TTL index. Tokens are 32 hex characters, stored as a sha256 hash, valid for 15 minutes, and single use.

### Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/public/auditionposts/:id` | anyone | Returns `PublicAuditionPostDto` with `Cache-Control: public, max-age=60`. An invalid id or missing post gives `404`. |
| GET | `/public/talents/:id` | anyone | Returns `PublicTalentDto`, for active non-admin users only. Never includes email, phone or birthdate. |
| GET | `/share/auditions/:id` | anyone | HTML with Open Graph and Twitter tags, a canonical URL, and a redirect to `${WEB_APP_URL}/public/auditions/:id`. |
| GET | `/share/talents/:id` | anyone | Same, for talent profiles. |
| GET | `/telegram/status` | authenticated | Returns `TelegramStatusDto`. |
| POST | `/telegram/link-token` | authenticated | Returns `{ url: 'https://t.me/<bot>?start=<token>' }`, or `503` when Telegram isn't configured. |
| DELETE | `/telegram/link` | authenticated | Unlinks the account. |
| POST | `/telegram/webhook` | Telegram | Requires the `X-Telegram-Bot-Api-Secret-Token` header to equal `TELEGRAM_WEBHOOK_SECRET`, else `403`. Handles `/start <token>`, bare `/start` and `/stop`. Always returns `200` for authenticated updates. |

### Share pages
- Every interpolated value goes through one tested `escapeHtml` function.
- `og:title` is the post title or talent name. `og:description` is the first 200 characters of the post text or bio.
- `og:image` is the avatar, falling back to `OG_DEFAULT_IMAGE_URL`. With neither, it's omitted and `twitter:card` is `summary`.
- The base URL is `PUBLIC_API_URL`, falling back to the request host.

### Telegram service
- Exports `isTelegramConfigured()`, `setTelegramSender(fn)` and `notifyMatchingUsers(auditionPostId)`.
- Registers an `auditionPost.created` listener. The listener starts delivery without awaiting it, so creating a post isn't slowed down.
- Matching mirrors `getPersonalizedAuditionPosts`:
  - The user's talent overlaps the post's talents.
  - The user's gender is among the post's genders.
  - The user's region and the post's region contain one another, case-insensitively.
  - The author and inactive users are excluded, and delivery is capped at 500 recipients.
- Each message has the title, talents, region, an excerpt, and a "View audition" button linking to the share URL.
- Sending:
  - Messages go out one at a time, each with its own try/catch.
  - A `403` from Telegram means the user blocked the bot, so that link is deleted.
  - Uses global `fetch` with a 5 second timeout.

### Contracts (`sharing.d.ts`)
```ts
export interface PublicAuthorDto { _id: string; fullName: string; avatar?: string; verification?: Verification }
export interface PublicAuditionPostDto { _id: string; title: string; text: string; talents: Talent[]; ageRange: { min: number; max: number }; languages: string[]; gender: Gender[]; region: string; isAcceptingApplication: boolean; applicationCount: number; createdAt: string; author: PublicAuthorDto }
export interface PublicTalentDto { _id: string; fullName: string; username: string; role: Role; talent?: Talent; otherTalents?: Talent[]; bio?: string; avatar?: string; showcasePics?: string[]; showcaseVids?: string[]; links?: string[]; certifications?: string[]; verification?: Verification; address?: { country: string; region: string } }
export interface TelegramStatusDto { configured: boolean; linked: boolean; botUsername?: string }
export interface TelegramLinkTokenDto { url: string }
```

### Web
- Public routes, not wrapped in `Authenticated`, in `routes/sharing.routes.tsx`: `/public/auditions/:id` and `/public/talents/:id`.
- `PublicAuditionPage.tsx` is the read-only post with the existing `Header`. Its "Apply" button goes to `/auditions/:id/apply`.
- `PublicTalentPage.tsx` is the read-only profile, with `VerifiedBadge` and `<ProfileMedia isOwner={false} />`.
- `ShareButton.tsx` builds `${VITE_API_URL}/share/<kind>s/<id>` and offers copy link, `navigator.share`, and "Share on Telegram".
- `TelegramLinkPanel.tsx` renders nothing when Telegram isn't configured; otherwise it shows Connect or Disconnect.
- New services: `services/publicService.ts` and `services/telegramService.ts`.
- Return-to after login: `Authenticated.tsx` passes the current path as `state.from`, and `Login.tsx` navigates there after sign-in, but only for a path starting with a single `/`.
- `index.html` gets a real title and description.

### Outside setup
- A bot from BotFather, providing `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME`.
- `TELEGRAM_WEBHOOK_SECRET`, registered with `setWebhook`. Put the exact `curl` command in `docs/features/public-sharing.md`.
- `PUBLIC_API_URL` and `OG_DEFAULT_IMAGE_URL`.
- Without Telegram config, status reports `configured: false`, link-token and webhook return `503`, and the listener does nothing.

### Tests
- `public.test.ts`:
  - Both endpoints work without a token.
  - No private fields appear in the response.
  - Inactive users, admins and malformed ids all give `404`.
- `share.test.ts`:
  - The Open Graph tags are present.
  - A post titled `<script>alert(1)</script>"` comes out escaped.
  - A missing post gives `404`.
- `telegram.test.ts` (with a fake sender):
  - Status reports `configured: false` when no env is set.
  - The link-token round trip links the chat.
  - A wrong webhook secret gives `403`.
  - An expired or reused token doesn't link.
  - Creating a post notifies a matching user, and not a non-matching user or the author.
  - A sender error doesn't fail post creation.
  - `/stop` unlinks.

---

## 5. Feature 3: media reels and self-tapes (`feature/media-reels`)

### Data model
New collection `mediaAsset.mongoose.ts`:
- Fields: `owner`, `kind` (`REEL | VOICE | SELF_TAPE`), `application` (self-tapes only), `title` (max 80), `url`, `thumbnailUrl`, `publicId`, `durationSec`, `bytes`, `format`, and timestamps.
- Indexes: `{ owner: 1, kind: 1 }`, and a partial unique index on `{ application: 1 }` for `SELF_TAPE`.

### Limits
- Up to 3 reels and 3 voice samples per user. One self-tape per application; a new upload replaces the old one.
- Video: mp4, webm or mov, up to 50 MB. Audio: mp3, m4a, wav or ogg, up to 10 MB.

### `utils/uploadMedia.ts` (modelled on `uploadImage.ts`)
- Multer disk storage in `os.tmpdir()`, one file per request, field name `file`.
- Extension and MIME allow-list, then a magic-byte check:
  - mp4, mov, m4a: `ftyp` at offset 4.
  - webm: `1A45DFA3`.
  - mp3: `ID3` or an `FF Ex` frame sync.
  - wav: `RIFF`…`WAVE`.
  - ogg: `OggS`.
- Uploads to Cloudinary with `resource_type: 'video'` into the folder `crew finder/media`.
- Always deletes the temp file. If the database write fails, destroys the Cloudinary asset.
- Exports `setMediaStore({ upload, destroy })` and `isMediaConfigured()`.

### Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/media/users/:userId` | anyone | Reels and voice samples. |
| POST | `/media/reels` | authenticated | Multipart `file` and optional `title`. `409` at the limit. |
| POST | `/media/voice-samples` | authenticated | Same, for audio. |
| DELETE | `/media/:id` | owner, admin | |
| GET | `/media/applications/:applicationId/self-tape` | applicant, post owner, admin | `404` when there's no tape. |
| PUT | `/media/applications/:applicationId/self-tape` | applicant only | Replaces any existing tape. |
| DELETE | `/media/applications/:applicationId/self-tape` | applicant, admin | |

- Self-tape authorisation reads `ApplicationModel` and `AuditionPostModel` directly. Do not edit the application controller or service.
- Do not import or compare status constants; feature 1 is renaming them in parallel.

### Contracts (`media.d.ts`)
```ts
export type MediaKind = 'REEL' | 'VOICE' | 'SELF_TAPE';
export interface MediaAssetDto { _id: string; owner: string; kind: MediaKind; title?: string; url: string; thumbnailUrl?: string; durationSec?: number; format?: string; createdAt: string }
export interface UserMediaDto { reels: MediaAssetDto[]; voiceSamples: MediaAssetDto[] }
```

### Web
- `ProfileMedia.tsx`:
  - Lists reels and voice samples using `<video>` / `<audio>` with `preload="none"`.
  - The owner gets upload with progress, client-side checks, and delete.
  - Visitors see nothing when the lists are empty.
- `ApplicationSelfTape.tsx`: plays the tape, plus upload, replace and remove when `canUpload`.
- `MediaUploadField.tsx` and `services/mediaService.ts`.
- `Apply.tsx`:
  - An optional self-tape input, uploaded after the application is created.
  - If the tape upload fails, the application still stands and the user is told they can add the tape from "My applications".

### Missing config and known limits
- Without Cloudinary config, uploads return `503`. Reads and deletes still work.
- Record these known limits in `docs/features/media-reels.md`:
  - Self-tape URLs are unguessable but not access-controlled.
  - Media isn't cleaned up when its user or application is deleted.

### Tests (`media.test.ts`, with a fake store)
- A valid mp4 header uploads and appears publicly.
- A fourth reel gives `409`.
- PNG bytes under an `.mp4` name give `400`, and so does an oversized file.
- Delete works for the owner and gives `403` for others.
- Self-tapes:
  - Upload and replace work, and replacing destroys the old tape.
  - The post owner can read the tape; a third user gets `403`.
  - Someone who isn't the applicant can't upload.
- With no store and no env, uploads give `503`.

---

## 6. Feature 4: verified badges and scam signals (`feature/trust-signals`)

### Data model
- `verificationRequest.mongoose.ts`:
  - `user`, `note` (20–1000 characters), `links` (1–5 http(s) URLs).
  - `status` (`pending | approved | rejected`), `badge` (`VERIFIED | FAMOUS`).
  - `adminNote`, `reviewedBy`, `reviewedAt`, and timestamps.
  - A partial unique index allows only one pending request per user.
- `postFlag.mongoose.ts`:
  - `auditionPost` (unique), `author`, `signals: [{ code, severity, excerpt }]`, `contentHash`.
  - `status` (`open | dismissed | actioned`), `action` (`none | close_post | delete_post`).
  - `adminNote`, `reviewedBy`, `reviewedAt`, and timestamps.
- The badge itself is `user.verification`. Do not edit the user model or the enums.

### Scam scanner (`services/scamSignals.ts`, a pure function)
`scanPost({ title, text }): ScamSignal[]` returns one signal per code, each with an excerpt.
- `UPFRONT_FEE` (high) matches:
  - "registration fee", "audition fee", "application fee", "processing fee", "deposit", "pay to apply", "send money".
  - A birr or ETB amount near "pay", "fee" or "send".
  - "telebirr", or "CBE" next to an account number.
  - The Amharic terms `ክፍያ`, `ብር`, `ቅድመ ክፍያ` and `መመዝገቢያ`.
- `OFF_PLATFORM_CONTACT` (medium) matches:
  - Ethiopian phone numbers: `+2519`, `+2517`, `09…`, `07…`.
  - Email addresses, `t.me/`, `wa.me/`.
  - The words whatsapp, telegram, viber and imo.
  - `@handle`, "DM me", "call me", "inbox me".

### Flag lifecycle (`services/flag.services.ts`)
- Listens to `auditionPost.created` and `auditionPost.updated`, and upserts the post's flag.
- If there are no signals and the flag is open, the flag is deleted.
- If a dismissed flag's content hash changes and the post still has signals, the flag reopens.
- Listens to `auditionPost.deleted` and removes the flag.
- Flags never block posting.

### Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/verifications` | authenticated | `409` if a request is already pending or the user already has a badge. |
| GET | `/verifications/mine` | authenticated | The latest request, or `null`. |
| GET | `/verifications` | admin | Optional `?status=`. |
| PUT | `/verifications/:id/review` | admin | Approval sets `user.verification`. `409` if the request was already reviewed (atomic `findOneAndUpdate`, as in `report.services.ts`). |
| DELETE | `/verifications/users/:userId/badge` | admin | Clears the badge. |
| GET | `/flags` | admin | Optional `?status=`, defaulting to `open`. |
| PUT | `/flags/:id/review` | admin | `close_post` stops applications on the post; `delete_post` uses the existing `deleteAuditionPost`. |
| POST | `/flags/rescan` | admin | Rescans all posts and returns counts. |

Also fix `endorsement.services.ts` so the automatic `ENDORSED` upgrade applies only when the user has no badge.

### Contracts (`trust.d.ts`)
```ts
export type VerificationRequestStatus = 'pending' | 'approved' | 'rejected';
export type GrantableBadge = 'VERIFIED' | 'FAMOUS';
export interface CreateVerificationRequest { note: string; links: string[] }
export interface ReviewVerificationRequest { decision: 'approved' | 'rejected'; badge?: GrantableBadge; adminNote: string }
export interface VerificationRequestDto { _id: string; user: Pick<UserDto, '_id' | 'fullName' | 'role' | 'talent' | 'verification'>; note: string; links: string[]; status: VerificationRequestStatus; badge?: GrantableBadge; adminNote?: string; reviewedAt?: string; createdAt: string }
export type ScamSignalCode = 'UPFRONT_FEE' | 'OFF_PLATFORM_CONTACT';
export interface ScamSignalDto { code: ScamSignalCode; severity: 'high' | 'medium'; excerpt: string }
export type FlagStatus = 'open' | 'dismissed' | 'actioned';
export type FlagAction = 'none' | 'close_post' | 'delete_post';
export interface ReviewFlagRequest { decision: 'dismissed' | 'actioned'; action: FlagAction; adminNote: string }
export interface PostFlagDto { _id: string; auditionPost: Pick<AuditionPostDto, '_id' | 'title' | 'text'>; author: Pick<UserDto, '_id' | 'fullName' | 'verification'>; signals: ScamSignalDto[]; status: FlagStatus; action: FlagAction; adminNote?: string; reviewedAt?: string; createdAt: string }
```

### Web
- `VerifiedBadge.tsx`: a distinct colour and accessible label per badge ("Verified", "Notable", "Endorsed by peers"). Keep the props unchanged.
- `VerificationPanel.tsx`: renders nothing for non-owners. The owner sees their badge, a pending notice, or the rejection note with the request form.
- New admin lists, following `AdminReportsList.tsx`: `AdminVerificationsList.tsx` and `AdminFlaggedPostsList.tsx`.
- `AdminPage.tsx`: new "Verifications" and "Flagged posts" tabs.
- New services: `services/verificationService.ts` and `services/flagService.ts`.

### Tests
- `scamSignals.test.ts`:
  - Each rule fires on English and Amharic samples.
  - A clean post produces nothing.
  - "Paid role, 5,000 birr per day" does not trigger `UPFRONT_FEE`.
- `flags.test.ts`:
  - A post with "registration fee 500 birr, call 0911…" is flagged with both codes.
  - A clean post isn't flagged.
  - Editing a flagged post to remove the scam text clears the open flag.
  - A dismissed flag reopens when the post is edited with new scam text.
  - Only admins can list and review flags.
  - `close_post` and `delete_post` do what they say.
  - Reviewing a flag twice gives `409`.
- `verifications.test.ts`:
  - Submitting works, and a second request gives `409`.
  - Validation rejects bad input.
  - Admin-only endpoints refuse other users.
  - Approval sets `verification`, and it appears in `GET /users/:id`.
  - Rejection allows a new request.
  - Revoking clears the badge.
  - An endorsement doesn't overwrite `VERIFIED`.

---

## 7. Feature 5: project workspaces (`feature/project-workspaces`)

Depends on feature 1. The roster is derived, not stored: booked members are the applications with status `BOOKED` on posts whose `project` is this project.

### Data model
- `project.mongoose.ts`:
  - `owner`, `title` (3–120 characters), `description` (max 2000).
  - `type` (`FILM | SERIES | COMMERCIAL | MUSIC_VIDEO | THEATRE | OTHER`).
  - `status` (`DEVELOPMENT | CASTING | IN_PRODUCTION | WRAPPED`, default `CASTING`).
  - `region`, `startDate`.
  - `manualMembers: [{ name, roleTitle, department: 'CAST' | 'CREW', user? }]`.
  - Timestamps, and an index on `{ owner: 1 }`.
- `auditionPost.mongoose.ts` gains `project: { type: ObjectId, ref: 'Project', index: true }`.
- Roster details for booked members:
  - Department is `CAST` when the post's talents include `ACTOR`, else `CREW`.
  - `roleTitle` is the post title.
  - `bookedAt` is the latest `BOOKED` entry in the status history.

### Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/projects` | `PRO_DIRECTOR` | |
| GET | `/projects` | authenticated | Own projects; an admin sees all. |
| GET | `/projects/:id` | owner, admin | `ProjectDetailDto`. |
| GET | `/projects/:id/summary` | authenticated | `{ _id, title, type }` only. |
| PUT | `/projects/:id` | owner, admin | |
| DELETE | `/projects/:id` | owner, admin | Unsets `project` on its posts, keeping the posts. |
| PUT | `/projects/:id/auditionposts/:postId` | owner | The caller must own both. A post belongs to at most one project. |
| DELETE | `/projects/:id/auditionposts/:postId` | owner, admin | |
| GET | `/projects/:id/roster` | owner, admin | `ProjectRosterDto`. |
| POST | `/projects/:id/members` | owner | |
| DELETE | `/projects/:id/members/:memberId` | owner | Manual members only. |

### Contracts (`projects.d.ts`)
```ts
export type ProjectType = 'FILM' | 'SERIES' | 'COMMERCIAL' | 'MUSIC_VIDEO' | 'THEATRE' | 'OTHER';
export type ProjectStatus = 'DEVELOPMENT' | 'CASTING' | 'IN_PRODUCTION' | 'WRAPPED';
export type Department = 'CAST' | 'CREW';
export interface CreateProjectRequest { title: string; description?: string; type: ProjectType; region?: string; startDate?: string }
export interface UpdateProjectRequest extends Partial<CreateProjectRequest> { status?: ProjectStatus }
export interface ProjectDto { _id: string; owner: string; title: string; description?: string; type: ProjectType; status: ProjectStatus; region?: string; startDate?: string; postCount: number; bookedCount: number; createdAt: string }
export interface ProjectPostSummaryDto { _id: string; title: string; talents: Talent[]; isAcceptingApplication: boolean; applicationCount: number; statusCounts: Partial<Record<ApplicationStatus, number>> }
export interface ProjectDetailDto extends ProjectDto { posts: ProjectPostSummaryDto[] }
export interface ProjectSummaryDto { _id: string; title: string; type: ProjectType }
export interface AddProjectMemberRequest { name: string; roleTitle: string; department: Department; userId?: string }
export interface RosterMemberDto { _id: string; source: 'booked' | 'manual'; department: Department; roleTitle: string; name: string; user?: Pick<UserDto, '_id' | 'fullName' | 'avatar' | 'talent' | 'verification'>; auditionPostId?: string; applicationId?: string; bookedAt?: string }
export interface ProjectRosterDto { cast: RosterMemberDto[]; crew: RosterMemberDto[]; openRoles: ProjectPostSummaryDto[] }
```

### Web
- Routes `/projects` and `/projects/:id`, wrapped in `Authenticated`.
- `ProjectsPage.tsx`: project cards and a new-project form.
- `ProjectDetailPage.tsx`, with two tabs:
  - **Auditions:** each post's status counts, a link to its pipeline board, and attach/detach controls.
  - **Cast and crew:** the roster by department, manual-member add and remove, and the open roles.
- `components/projects/`: `ProjectForm`, `ProjectCard`, `RosterTable`, `AddMemberForm`, `AttachPostSelect`.
- `PostProject.tsx` (the slot): the owner gets a project picker; other viewers see the project title; it renders nothing when the post has no project.
- `services/projectService.ts`.
- `Header.tsx` gets a "Projects" link for `PRO_DIRECTOR`.

### Tests (`projects.test.ts`, plus `test/helpers/projects.ts`)
- Only directors can create projects.
- The project list is scoped to its owner; another director gets `403`.
- Attaching requires owning both the project and the post. Attaching to a second project moves the post.
- The roster fills when an application is moved to `BOOKED` through `PATCH /applications/:id/status`: an `ACTOR` post adds to cast, a `GAFFER` post to crew.
- Moving the application back to `OFFERED` removes the member.
- Manual members can be added and removed.
- Deleting a project keeps its posts, with `project` unset.
- The summary endpoint exposes only the id, title and type.
