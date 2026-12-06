# Crew Finder monorepo

This repository keeps the web client and API in one checkout with a shared Node.js runtime pin and separate package manifests.

Use Node.js `26.14.0` from the root `.nvmrc`. Both applications use TypeScript and keep their own dependency manager and lockfile.

## Applications

- [`apps/web`](apps/web/README.md) is the Vite, React, and TypeScript client. Run its setup and scripts from `apps/web`.
- [`apps/api`](apps/api/README.md) is the Express and Mongoose API. Run its setup and scripts from `apps/api`.

The web app reads `VITE_API_URL`; the API reads the environment variables described in `apps/api/.env.example`. The services still install and run independently. No root workspace or shared package is configured.

## Local history

This is a current snapshot of the two local feature branches. Their source repositories remain beside this directory with their original Git histories and remotes. This repository starts with one current-dated snapshot commit; it does not rewrite or combine the source histories.

The frontend uses Yarn and the API uses npm. Install, typecheck, and build them from their respective directories as described in each application README.
