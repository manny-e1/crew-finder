# Pipeline board

Directors move each application through six stages: Applied, Shortlisted, Callback, Offered, Booked and Rejected. The board is at `/auditions/:id/pipeline` and only the post's owner can open it. The audition page shows the owner an "Open pipeline board" link.

## Statuses and moves

| From | Allowed targets |
|---|---|
| Applied, Shortlisted, Callback, Offered | any other of these four, or Rejected |
| Offered | also Booked |
| Booked | Offered |
| Rejected | Applied, Shortlisted, Callback, Offered |

Moving to the current status does nothing and returns `200`. Any other move returns `409`. The same rules apply to `PATCH /applications/:id/status` and to `applicationStatus` on `PUT /applications/:id`. Applicants can withdraw only while their application is Applied.

`PATCH /applications/:id/status` takes `{ "status": "CALLBACK", "note": "optional, up to 500 characters" }`. Only the post owner or an admin can call it. The note is saved on the new status history entry.

`GET /applications/audition/:auditionPostId?status=SHORTLISTED` filters the list by stage.

## Migrating existing data

Applications created before this change use the old statuses. Run the migration once per environment, **before** deploying the new API, or right after it. Until it runs, old applications cannot be moved, because their status is not one the new rules know.

It changes:

- `PENDING` to `APPLIED`
- `APPROVED` to `SHORTLISTED`

It changes both `applicationStatus` and every `statusHistory[].status`. It is idempotent: running it again changes nothing and reports zero updates.

From `apps/api`, with `.env` holding `MONGO_DB_LOCAL`:

```bash
npx tsx src/scripts/migrateApplicationStatus.ts
```

To point it at another database without editing `.env`, set `MIGRATION_DB_URL`. It takes precedence over `MONGO_DB_LOCAL`:

```bash
MIGRATION_DB_URL="mongodb+srv://..." npx tsx src/scripts/migrateApplicationStatus.ts
```

After `npm run build`, the compiled script runs without `tsx`:

```bash
node dist/src/scripts/migrateApplicationStatus.js
```

The script prints how many status fields and history arrays it updated. Back up the `applications` collection before running it against production.

The new `{ auditionPostId: 1, applicationStatus: 1 }` index is created by Mongoose when the API starts, unless `autoIndex` is turned off. If it is off, create the index by hand.

## Manual checks

1. Open the board for a post you own. Drag a card to Shortlisted, reload, and see that it stays there.
2. Drag an Applied card to Booked. The column turns red, the card stays where it was, and an error appears on the card.
3. Use a card's "Move to" list without dragging. Only allowed stages are listed.
4. Click a card's name to open the application. Move it with a note and see the note in its history.
5. As another user, open `/auditions/<id>/pipeline`. You are sent back to the audition page.
