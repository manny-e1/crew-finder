# Crew Finder monorepo

This repository keeps the web client and API in one checkout while preserving their independent runtimes and package manifests.

## Applications

- [`apps/web`](apps/web/README.md) is the Vite, React, and TypeScript client. Run its setup and scripts from `apps/web`.
- [`apps/api`](apps/api/README.md) is the Express and Mongoose API. Run its setup and scripts from `apps/api`.

The web app reads `VITE_API_URL`; the API reads the environment variables described in `apps/api/.env.example`. The services still install and run independently. No root workspace or shared package is configured.

## Local history

This is a current snapshot of the two local feature branches. Their source repositories remain beside this directory with their original Git histories and remotes. This repository starts with one current-dated snapshot commit; it does not rewrite or combine the source histories.

The package manifests and lockfiles are copied unchanged. The frontend still uses Yarn and the API still uses npm.
