# Deployment

invite-me deploys to Cloudflare Workers with D1, using Alchemy. Production deploys run
from GitHub Actions. Do not deploy production from a laptop.

## Why CI only

The production `INVITE_LINK_KEY` is only in Infisical's `prod` environment. A deploy from a laptop uses whatever `.env`
the laptop has, and a different key makes every guest link ever sent stop working. Keep production
values in Infisical, and let CI deploy them.

## The pipeline

`.github/workflows/deploy.yml` runs on:

- every push and pull request, for the **check** job, and
- pushes to `master`, for the **deploy** job after check passes.

**Check job** (`ubuntu-latest`):

1. `bun install --frozen-lockfile`
2. `bun x oxlint`
3. `bun run check-types`
4. `bun test packages apps`
5. `bun run seo-check`

`.github/workflows/audit.yml` runs `bun audit` every week, and on pull requests that change a dependency.

**Deploy job** (`master` only, environment `production`):

1. `bun install --frozen-lockfile`
2. `bun alchemy deploy --stage prod --yes` in `packages/infra`

Alchemy applies the D1 migrations in `packages/db/src/migrations` during deploy.

The `production` environment accepts deployments from `master` only.

## Secrets and variables

Everything lives in Infisical, in the `prod` environment of the project, at `/`. The deploy job reads it there and nowhere
else. See [INFISICAL.md](../INFISICAL.md).

GitHub holds only what the job needs to log in to Infisical:

| Name | Where |
|---|---|
| `INFISICAL_CLIENT_SECRET` | A secret of the `production` environment. Never a repository secret: a workflow on any branch could read that. |
| `INFISICAL_CLIENT_ID`, `INFISICAL_PROJECT_SLUG` | Repository variables |

**Secrets**

| Name | Used for |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Deploy token, scoped to what the deploy needs |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account |
| `BETTER_AUTH_SECRET` | Session signing (at least 32 characters) |
| `INVITE_LINK_KEY` | Guest link derivation (at least 32 characters). Do not rotate lightly. |
| `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `RESEND_API_KEY` | Sign-in codes by email. Optional; needs `EMAIL_FROM` too |
| `GH_OAUTH_CLIENT_SECRET` | GitHub sign-in (passed to the job as `GITHUB_CLIENT_SECRET`) |

**Settings, not secret, kept beside them**

| Name | Used for |
|---|---|
| `CORS_ORIGIN` | The production web origin (the only origin allowed to make writes) |
| `EMAIL_FROM` | The sender of sign-in codes, on a domain verified at Resend, like `Invite Me <hello@example.com>` |
| `GOOGLE_CLIENT_ID` | Google sign-in |
| `GH_OAUTH_CLIENT_ID` | GitHub sign-in (passed as `GITHUB_CLIENT_ID`) |
| `VITE_POSTHOG_KEY` | Your PostHog project. Optional; without it nothing is recorded |
| `VITE_POSTHOG_HOST` | PostHog's address. Optional; the EU one by default |
| `API_DOMAIN`, `WEB_DOMAIN` | The two addresses to serve from, on a zone in your Cloudflare account. Set both when you host your own copy; without them the project's own are used |

The job maps these to the names the server reads. Check `.github/workflows/deploy.yml` if you change one.

## Creating the Cloudflare token

`packages/infra/stacks/github.ts` is a one-off helper. It mints a Cloudflare API token scoped to what the
deploy needs, and stores it with the account ID as repository secrets. Copy both to Infisical, then delete them from GitHub:

```sh
cd packages/infra
bun alchemy deploy --config stacks/github.ts --stage github
```

Run it once, and again only to rotate the token or change its scope. It needs a GitHub token with
access to set repository secrets. Read the file before you run it.

## Deploying

1. Merge to `master`. CI runs the checks, then deploys to the `prod` stage.
2. Watch the **Deploy** job in the Actions tab.
3. Open the production web origin and sign in with a test account to confirm.

To tear down a stage, `bun run destroy` runs `alchemy destroy` in `packages/infra`. Do not run it against
production unless you mean to delete the stage.

## Rotating secrets

- **Sessions** (`BETTER_AUTH_SECRET`): rotating signs everyone out. Hosts sign in again.
- **Guest links** (`INVITE_LINK_KEY`): rotating makes every link ever sent show "not available". Only rotate
  if the key has leaked, and then tell hosts they must resend links. The links will need to be rebuilt.
- **Sign-in apps**: change the client secret in the provider's console, then update the value in Infisical.
- **Cloudflare token**: create a new token with the same scope, update `CLOUDFLARE_API_TOKEN` in Infisical, then revoke the old one.

## Before the first deploy

- Create the Google and GitHub OAuth apps. Their callback URLs must point at the production API origin
  (the value in `BETTER_AUTH_URL`) with the path Better-Auth uses. Check the Better-Auth documentation
  for the callback path, because this guide does not verify it.
- Set `CORS_ORIGIN` to the web origin exactly, with no trailing slash.
