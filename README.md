# Crew Finder monorepo

This repository keeps the web client and API in one checkout with a shared Node.js runtime pin and separate package manifests.

Use Node.js `26.14.0` from the root `.nvmrc`. Both applications use TypeScript and keep their own dependency manager and lockfile.

## Run both apps

Install both sets of dependencies from the repository root:

```sh
npm run install:apps
```

Set `VITE_API_URL` in `apps/web/.env` and configure `apps/api/.env` using its example. Start both development servers together with:

```sh
npm run dev
```

Use `npm run typecheck` or `npm run build` from the root to check or build both apps. The API stays on npm and the web client stays on Yarn; the root scripts coordinate them without mixing their dependency trees.

## Applications

- [`apps/web`](apps/web/README.md) is the Vite, React, and TypeScript client. Run its setup and scripts from `apps/web`.
- [`apps/api`](apps/api/README.md) is the Express and Mongoose API. Run its setup and scripts from `apps/api`.

The web app reads `VITE_API_URL`; the API reads the environment variables described in `apps/api/.env.example`. Each app can also be installed and run independently from its own directory.

## Shared contracts

`packages/contracts` contains the TypeScript request and response shapes used by both apps. The package is declaration-only, so it shares API contracts without adding another runtime dependency or build step.

## Local history

This is a current snapshot of the two local feature branches. Their source repositories remain beside this directory with their original Git histories and remotes. This repository starts with one current-dated snapshot commit; it does not rewrite or combine the source histories.

The frontend uses Yarn and the API uses npm. The root scripts and CI workflow provide one place to coordinate the two applications.
