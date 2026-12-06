# crew-finder-server
A Node/Express REST API for the Crew Finder web application.

## Local setup

Use Node.js and npm, then install the locked dependencies:

```sh
npm ci
```

Copy `.env.example` to `.env` and set the database, signing, email, and Cloudinary values. Set `WEB_APP_URL` to the frontend origin; it controls email links and the browser origin allowed by CORS. The API uses bearer tokens and does not enable cookie credentials. The server listens on port `5000` by default; set `PORT` to override it.

Start the API with:

```sh
npm run dev
```

Use `npm start` to run the server without the development file watcher. The API connects to `MONGO_DB_LOCAL` before it starts listening.

Before deploying the application uniqueness index, check the existing `applications` collection for repeated `(auditionPostId, applicantId)` pairs and resolve any duplicates. The index prevents concurrent requests from creating duplicate applications.

## Tests

The Jest setup requires `MONGO_DB_TEST` to point to a separate database whose name ends in `_test`. It refuses to use the configured local or production database. Do not run tests until that database is available.

When the isolated test database is configured, run the suite with:

```sh
npm test
```
