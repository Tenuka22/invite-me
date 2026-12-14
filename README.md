# invite-me

[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue.svg)](LICENSE)
[![CI](https://github.com/Tenuka22/invite-me/actions/workflows/deploy.yml/badge.svg)](https://github.com/Tenuka22/invite-me/actions/workflows/deploy.yml)

invite-me is a web app for wedding invitations. A host makes a card from one of
four designs, adds guests, and shares a private link with each party. Guests open
their link, see their own invitation, and reply yes, maybe or no. Hosts can print
the cards or download a PDF.

You can run invite-me on your own Cloudflare account, or use a public deployment if the
person running it has one.

## What it does

- **Cards.** Names, date, times, venue, host lines, RSVP contacts and house rules, with
  a live preview. Maps links are resolved to coordinates so guests can open the venue.
- **Four designs (presets).** Traditional Golden Caller, Beira Dusk, Ceylon Block Print
  and Sanni Tiles, each with a few look options. Guests fit on one screen.
- **Guests.** Add parties with seat counts, revoke a link, and see a running total of
  allotted, confirmed, maybe and declined seats.
- **Guest links.** Each link is `/i/<clientId>/<partyId>.<secret>`. Links are not stored
  in the database; they are derived from a server key. See [docs/architecture.md](docs/architecture.md#guest-links).
- **Replies.** Guests answer yes, maybe or no and give a head count. Requests are rate limited.
- **Print and PDF.** Print sheets in A4, A5 or A6, portrait or landscape, with optional
  cut marks. The server can render the same sheets to a PDF.
- **Sign in** with Google or GitHub. A provider appears only when its credentials are set.

Not built yet: co-hosts (the table exists, the UI shows "coming soon"), and email
one-time codes (the sender exists behind a feature flag that is off). See [PRODUCT.md](PRODUCT.md).

## Stack

| Part | Technology |
|---|---|
| Web app | TanStack Start and TanStack Router, React, Tailwind CSS v4, Base UI |
| API | oRPC on Hono, running on a Cloudflare Worker |
| Data | Drizzle ORM on Cloudflare D1 (SQLite) |
| Auth | Better-Auth |
| Infra | Alchemy (infrastructure as code) |
| Tooling | Bun, Nx, oxlint, oxfmt |

## Repository layout

```
apps/
  web/        TanStack Start web app (host screens, guest pages, print sheets, presets)
  server/     Hono Worker: /rpc (oRPC), /api/auth (Better-Auth), /api/print-pdf
packages/
  api/        oRPC routers and invitation logic (card, parties, guest links, rate limits)
  auth/       Better-Auth configuration
  db/         Drizzle schema and D1 migrations
  ui/         Design tokens and the shared component library
  infra/      Alchemy stack: Worker, D1, browser binding, CI secrets helper
docs/         Guides, design system, audits, and history
```

## Getting started

Follow [docs/getting-started.md](docs/getting-started.md). In short:

```sh
bun install
bun run dev        # API on http://localhost:4000, web on http://localhost:4001
```

Local dev needs a Cloudflare account and the Alchemy profile described in that guide.

## Documentation

- [docs/README.md](docs/README.md): index of all docs
- [docs/getting-started.md](docs/getting-started.md): set up a dev environment
- [docs/architecture.md](docs/architecture.md): how the parts fit together
- [docs/deployment.md](docs/deployment.md): CI, production secrets, and deploys
- [docs/presets.md](docs/presets.md): how designs are built and how to add one
- [DESIGN.md](DESIGN.md) and [docs/design-system/](docs/design-system/): the visual system
- [CONTRIBUTING.md](CONTRIBUTING.md): how to contribute
- [CHANGELOG.md](CHANGELOG.md): what changed

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Please follow the
[Code of Conduct](CODE_OF_CONDUCT.md). To report a security problem, follow [SECURITY.md](SECURITY.md) and
do not open a public issue.

## Licence

invite-me is free software, licensed under the
[GNU Affero General Public License v3.0 or later](LICENSE) (AGPL-3.0-or-later).

In plain terms:

- You can use, study, change and share the code, including for commercial purposes.
- If you distribute a modified version, you must share its source under the same licence.
- If you run a modified version as a network service that other people use, you must
  offer those users the source of your modified version. This is the part that differs
  from the plain GPL.
- The software comes with no warranty.

This summary is not legal advice. The licence text in [LICENSE](LICENSE) is what applies.

Copyright (C) 2026 Tenuka (Tenu22)
