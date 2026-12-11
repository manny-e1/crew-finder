# crew-finder-server
A Node/Express REST API for the Crew Finder web application.

## Local setup

From the monorepo root, `npm run dev` starts both apps, `npm run typecheck` checks both, and `npm run build` builds both. The API can still be run independently with the steps below.

Use Node.js `26.14.0` from the monorepo root `.nvmrc` and npm, then install the locked dependencies:

```sh
npm ci
```

Copy `.env.example` to `.env` and set the database, signing, email, and Cloudinary values. Set `WEB_APP_URL` to the frontend origin; it controls email links and the browser origin allowed by CORS. The API uses bearer tokens and does not enable cookie credentials. The server listens on port `5000` by default; set `PORT` to override it.

Compile the TypeScript source and start the API with:

```sh
npm run build
npm start
```

For local development, start the API with:

```sh
npm run dev
```

The API connects to the Postgres database in `DATABASE_URL` before it starts listening. `npm run build` writes JavaScript output to `dist/`.

## Database

The schema lives in `src/db/schema.ts` (Drizzle ORM) and the SQL migrations in `drizzle/`. Apply migrations before starting the API, locally and on every deploy:

```sh
npm run db:migrate
```

After changing the schema, generate a new migration and commit it:

```sh
npm run db:generate
```

`npm run db:studio` opens Drizzle Studio to browse the data. `npx tsx src/scripts/seedDev.ts` resets a database whose name ends in `_dev` and fills it with sample accounts.

### Moving data from MongoDB

`src/scripts/importFromMongo.ts` copies an existing MongoDB database into an empty Postgres database in one transaction. Each ObjectId becomes a uuid with the same hex digits, so references stay intact. Rows with missing references, invalid values or duplicates are skipped and counted in the output.

```sh
MONGO_IMPORT_URL=mongodb://... DATABASE_URL=postgres://... npx tsx src/scripts/importFromMongo.ts
```

## Tests

The Jest setup requires `DATABASE_URL_TEST` to point to a separate Postgres database whose name ends in `_test`. It refuses to use the configured local or production database, and applies the migrations before the suite runs.

When the isolated test database is configured, run the suite with:

```sh
npm test
```
