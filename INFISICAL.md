# Infisical secrets: invite-me

Secrets for this project live in Infisical (org `Tenuka22`), not in committed files.

- Project: **invite-me**
- Project ID: `dcbbe22a-82b4-491e-bb4c-68a55160f11f`
- Dashboard: https://app.infisical.com/organizations/45defc01-0d5b-47b0-884c-2af6a44a29c9/projects/secret-management/dcbbe22a-82b4-491e-bb4c-68a55160f11f/overview
- Environments: `dev` (Development), `prod` (Production)
- Layout: one folder per app/package, mirroring the repo path (e.g. `/apps/web`). A root `/` folder holds repo-level secrets.

## Contents
Key names only; values are in Infisical. Local `.env` / `.env.local` were imported into `dev`; `.env.production` / `.env.prod.local` into `prod`.

### dev
| Folder | Keys |
|---|---|
| `/apps/server` | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CORS_ORIGIN`, `INVITE_LINK_KEY` |
| `/apps/web` | `VITE_SERVER_URL` |

### prod
| Folder | Keys |
|---|---|
| `/` | `ADMIN_EMAIL`, `BETTER_AUTH_SECRET`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CORS_ORIGIN`, `GH_OAUTH_CLIENT_ID`, `GH_OAUTH_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `INVITE_LINK_KEY`, `VITE_POSTHOG_KEY` |

This repo has `.env.schema` files (varlock). The schemas still define required keys and types; Infisical supplies the values.

## One-time setup
1. Install the CLI: `npm i -g @infisical/cli` (or `scoop install infisical` / `brew install infisical`).
2. Log in: `infisical login` (Infisical Cloud, US region).
3. `.infisical.json` at the repo root already links this repo to the project. If it is missing, run `infisical init` and pick **invite-me**.

## Daily use
Run a command with secrets injected for one folder:
```sh
infisical run --env=dev --path=/apps/server -- bun run dev
infisical run --env=prod --path=/apps/server -- <command>
```
Add `--recursive` to also load subfolders. Folders are separate scopes: pass the `--path` of the app you are running.

Write a local `.env` from Infisical (keep it git-ignored):
```sh
infisical export --env=dev --path=/apps/server --format=dotenv > .env
```

## Managing secrets
```sh
infisical secrets --env=dev --path=/apps/server                  # list
infisical secrets set KEY=value --env=dev --path=/apps/server    # add/update
infisical secrets delete KEY --env=dev --path=/apps/server
```
New app: create a folder with the app's path in both `dev` and `prod`, then add its keys. Keep key names identical across environments.

## Rules
- Never commit `.env*` files with real values; keep them in `.gitignore`.
- Production values go only in `prod`. Rotate in Infisical, then redeploy.
- CI/deploys: use a Machine Identity (Access Control > Machine Identities) with read-only access to `prod`, not a personal login.

## Cloudflare / Alchemy deploys
Alchemy reads its inputs (Cloudflare token, `ALCHEMY_PASSWORD`, app secrets) from the environment, so inject them from Infisical:
```sh
infisical run --env=prod --path=/ --recursive -- bash -c "cd packages/infra && bun alchemy deploy --stage prod"
```
Use `--env=dev` for dev stages. `--recursive` merges every folder; if two folders define the same key, the deeper path wins, so scope with `--path=/packages/infra` when that matters.

### GitHub Actions
`.github/workflows/deploy.yml` reads every production value from Infisical `prod` through its REST API and masks each one in the logs. Nothing falls back to GitHub, which holds only the login:
- variable `INFISICAL_CLIENT_ID`, and `INFISICAL_CLIENT_SECRET` as a secret of the `production` environment: Machine Identity `github-actions-deploy` (Universal Auth, read-only `viewer` on this project)
- variable `INFISICAL_PROJECT_SLUG`: this project's slug

To add a value: put it in `prod` at `/`. The next deploy picks it up.
