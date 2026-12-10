# Verified badges and scam signals

Branch: `feature/trust-signals`.

## Verified badges

Users request a badge from their profile with a note (20 to 1000 characters) and 1 to 5 http(s) links. Evidence is a note and links only; no ID uploads are accepted.

- One pending request per user (partial unique index). A user who already has a badge gets `409`.
- An admin approves with `VERIFIED` or `FAMOUS`, or rejects, with a review note. Reviews use an atomic `findOneAndUpdate` on `status: 'pending'`, so a second review gets `409`.
- Approval writes `user.verification`. An admin can clear it with `DELETE /verifications/users/:userId/badge`.
- The automatic `ENDORSED` upgrade in `endorsement.services.ts` now runs only for users with no badge, so it never overwrites `VERIFIED` or `FAMOUS`.
- Badge labels on the web: "Verified", "Notable" (`FAMOUS`), "Endorsed by peers".

## Scam signals

`services/scamSignals.ts` exports the pure function `scanPost({ title, text })`. It returns at most one signal per code, each with an excerpt:

- `UPFRONT_FEE` (high): fee and deposit phrases, a birr/ETB amount near "pay", "fee" or "send", telebirr, CBE next to an account number, and the Amharic terms `ክፍያ`, `ብር`, `ቅድመ ክፍያ`, `መመዝገቢያ`. An amount followed by "per day/hour/week/month" does not count, so "Paid role, 5,000 birr per day" is not flagged.
- `OFF_PLATFORM_CONTACT` (medium): Ethiopian phone numbers, emails, `t.me/`, `wa.me/`, messaging app names, `@handle`, "DM me", "call me", "inbox me".

**The Amharic keywords need a review by a native speaker before launch.** `ብር` and `ክፍያ` are common words, so honest posts that mention pay in Amharic will be flagged and the false-positive rate is unknown. The English rules also need tuning against real posts.

## Flag lifecycle

Flags never block a post. `services/flag.services.ts` listens to the `auditionPost.*` events:

- created or updated: the post is rescanned and its flag is upserted.
- No signals and the flag is open: the flag is deleted.
- A dismissed flag reopens if the post content changed and still has signals.
- Deleted: the flag is removed, except a flag actioned with `delete_post`, which is kept as the moderation record.

Admin actions: `dismissed`, `close_post` (sets `isAcceptingApplication` to false) or `delete_post`. `POST /flags/rescan` rescans every post and returns `{ scanned, flagged }`; run it once after deploying to flag existing posts.

## Endpoints

| Method | Path | Who |
|---|---|---|
| POST | `/verifications` | authenticated |
| GET | `/verifications/mine` | authenticated |
| GET | `/verifications?status=` | admin |
| PUT | `/verifications/:id/review` | admin |
| DELETE | `/verifications/users/:userId/badge` | admin |
| GET | `/flags?status=` (default `open`) | admin |
| PUT | `/flags/:id/review` | admin |
| POST | `/flags/rescan` | admin |

The admin page has "Verifications" and "Flagged posts" tabs.
