# Getting started

This guide sets up a development environment. It covers the full local stack (API and web
app with a local D1 database) and the web-only option.

## Before you start

- **Bun.** The repo pins `bun@1.4.4` (see `packageManager` in the root `package.json`). Install Bun from [bun.sh](https://bun.sh).
- **Git.** On Windows, `core.autocrlf=true` is the setting the repo was written with. Keep the line endings of files you edit.
- **A Cloudflare account**, for `bun run dev`. The local stack reads Alchemy state, so it needs a profile for your account.
- **Google or GitHub OAuth apps**, optional. Without them, sign-in is off, but the app still runs.

## 1. Install

```sh
git clone https://github.com/Tenuka22/invite-me.git
cd invite-me
bun install
```

`bun install` runs a `postinstall` step (`env:generate`) that generates the typed env files
for `apps/web`, `apps/server` and `packages/db` from their `.env.schema` files.

If `bunx` is not on your PATH on Windows, use `bun x` instead. For example, `bun x oxlint`.

## 2. Set environment variables

Each app reads its variables from a `.env.schema` file. These files list every variable,
its type and which ones are required.

| File | What it configures |
|---|---|
| `apps/server/.env.schema` | API Worker: sessions, guest links, CORS, sign-in providers |
| `apps/web/.env.schema` | Web app: `VITE_SERVER_URL`, the URL of the API |
| `packages/infra/.env.schema` | Alchemy: `ALCHEMY_PASSWORD` |

The values that matter for local development:

- `BETTER_AUTH_SECRET`: at least 32 characters. Signs sessions.
- `INVITE_LINK_KEY`: at least 32 characters. Derives every guest link. Use a value you keep for
  local work only. Production links depend on the production key, so never reuse the production value
  locally, and never change the production value casually.
- `BETTER_AUTH_URL` and `CORS_ORIGIN`: the URLs of the API and the web app for your setup.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, or `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.
  A provider is switched on only when both of its values are set.

Generate a secret with `bun -e "console.log(crypto.randomUUID()+crypto.randomUUID())"`, or any
password generator. Put the values in the `.env` file next to each schema (`apps/server/.env`,
`apps/web/.env`). Those files are ignored by git and must stay that way.

## 3. Set up the Cloudflare profile

`bun run dev` runs Alchemy, which needs a profile for your Cloudflare account:

```sh
cd packages/infra
bun x alchemy profile edit
cd ../..
```

If your shell has `CI=true` set, Alchemy ignores the saved profile and fails with
`Missing required env: CLOUDFLARE_ACCOUNT_ID`. Unset `CI`, or run the command without it:

```sh
env -u CI bun run dev
```

## 4. Run the full stack

```sh
bun run dev
```

This runs `alchemy dev` in `packages/infra`. It starts:

- the API Worker on **http://localhost:4000**, with a local D1 database, and
- the web app on **http://localhost:4001**.

Open http://localhost:4001 in a browser. You are signed in already, as a developer account that exists only on
your machine. Sign out from the profile to see the signed-out pages; the login page then offers
"Continue as a developer". The API answers this only when `BETTER_AUTH_URL` is on `localhost`. The real
providers work once you set their credentials.

## Web app only

If you are working on the UI and do not need the API locally, run:

```sh
bun run dev:web
```

This starts the Vite dev server on **http://localhost:3001**. It calls the API at
`VITE_SERVER_URL`, which is set in your local `apps/web/.env`. Point it at a running API: either a
deployed one or one you run yourself. Allow that API's CORS origin to be `http://localhost:3001`.

## Commands

Run these from the repository root.

| Command | What it does |
|---|---|
| `bun run dev` | Full local stack (API on 4000, web on 4001) through Alchemy |
| `bun run dev:web` | Web app only, on port 3001 |
| `bun run build` | Build the workspace (Nx) |
| `bun run check-types` | TypeScript checks for the workspace, including a web build |
| `bun test packages/api` | API tests |
| `bun x oxlint` | Lint |
| `bun x oxfmt --check <files>` | Check formatting for specific files |
| `bun run db:generate` | Generate a D1 migration from schema changes in `packages/db` |
| `bun run env:generate` | Regenerate the typed env files |
| `bun run deploy` | Deploy with Alchemy (see [deployment.md](deployment.md); do not run for production from a laptop) |

Do not run `bun run check`. It runs `oxfmt --write` across the whole repo and rewrites
about 170 CRLF files. See [CONTRIBUTING.md](../CONTRIBUTING.md#checks-before-you-open-a-pull-request).

## Database changes

Edit the schema in `packages/db/src/schema/`, then run:

```sh
bun run db:generate
```

The migration is written to `packages/db/src/migrations/`. Commit it with the schema change.
Alchemy applies the migrations folder to D1 when it deploys.

## Troubleshooting

- **`Missing required env: CLOUDFLARE_ACCOUNT_ID`**: see step 3 (`CI=true`).
- **Guest links show "not available"**: the link was made with a different `INVITE_LINK_KEY`, or the
  party was revoked.
- **Sign-in buttons are missing**: the provider's client ID or secret is not set.
- **The guest page fails to load from the web app**: check that `VITE_SERVER_URL` points at the API and
  that the API's `CORS_ORIGIN` matches the web origin exactly, including the port.
