# Crew Finder web app

Crew Finder helps creative professionals discover audition opportunities, build talent profiles, apply to posts, and communicate with production teams. This repository contains the React and TypeScript web client, built with Vite.

## Run locally

From the monorepo root, `npm run dev` starts the API and frontend together. `npm run typecheck` and `npm run build` coordinate both apps; the frontend can also be run independently with the steps below.

Use Node.js `26.14.0` from the monorepo root `.nvmrc`, then install dependencies with Yarn from this directory:

```sh
yarn install
```

Create a `.env` file in the project root and point the client at the running API:

```sh
VITE_API_URL=http://localhost:5000
```

Start the development server:

```sh
yarn start
```

Vite prints the local address when the server is ready. The API and its required database and email settings are documented in the [backend repository](https://github.com/manny-e1/crew_finder_backend). Run `yarn typecheck` to check TypeScript without creating build output.

## Production build

Set `VITE_API_URL` to the deployed API origin, then run:

```sh
yarn build
```

Vite writes the production site to `dist/`. Serve that directory from a static host configured to send application routes back to `index.html`.

## Main features

- Search audition posts by their available filters and sort order
- Browse talent profiles and endorsements
- Apply to auditions and review application status history
- Review applications for auditions you manage
- Message other members and manage a personal profile

## Notes

- The Vite development server uses the script named `start` in `package.json`.
- The repository defines typecheck and production build scripts, but no test script.
- Keep deployment credentials and local `.env` values out of source control.
