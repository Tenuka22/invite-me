<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo/horizontal/horizontal-paper.svg">
    <img src="brand/logo/horizontal/horizontal-betel.svg" alt="Invite Me" width="320">
  </picture>
</h1>

**Wedding and birthday invitations for Sri Lanka.** Pick a design, add your families, and send each one a private link. Their replies come back as they arrive.

**[Open the app](https://invite-me.tenu22.dev)** · [Try the designs](https://invite-me.tenu22.dev/designs), no account needed · [Report a problem](https://github.com/Tenuka22/invite-me/issues/new/choose)

[![CI and Deploy](https://github.com/Tenuka22/invite-me/actions/workflows/deploy.yml/badge.svg)](https://github.com/Tenuka22/invite-me/actions/workflows/deploy.yml)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-2E7D3A.svg)](LICENSE)

![Six of the designs: Golden Caller, Palace Doors, Beira Dusk, Ceylon Block Print, Sanni Tiles and Poppy Press](docs/images/designs.webp)

## What it does

- **Eighteen designs.** Fourteen for weddings and four for birthdays, each with its own opening: necklaces that swing, doors that open on a lamplit hall, lamps you float on Beira Lake, a cake with a candle for every year.
- **English or Sinhala.** Choose the language of each guest's page.
- **A private link for every family.** Guests open it from WhatsApp, see who invited them and how many seats they have, and answer yes, maybe or no. No app and no account.
- **One leaf, one seat.** In Sri Lanka, close family are traditionally invited with a sheaf of betel leaves. Here each seat is a leaf, and it changes as the family answers.
- **A guest list that keeps up.** Paste a whole list at once, edit or remove a guest, turn a link off and on, show its QR code, and export to CSV.
- **Manage it together.** Send your partner a link and you both edit the card, add guests and see replies.
- **Print it too.** A4, A5 or A6, or a PDF, with cut marks for a print shop.

![The guest list: 13 of 25 seats coming, with a betel leaf for each seat](docs/images/guests.webp)

*Sample families.*

The host app is in English only, and there is no Tamil yet. See [PRODUCT.md](PRODUCT.md).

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
  server/     Hono Worker: /rpc (oRPC), /api/auth (Better-Auth)
packages/
  api/        oRPC routers and invitation logic (card, parties, guest links, rate limits)
  auth/       Better-Auth configuration
  db/         Drizzle schema and D1 migrations
  ui/         Design tokens and the shared component library
  infra/      Alchemy stack: Worker, D1, CI secrets helper
brand/        Logo, icons, patterns and pictures, with a guide
docs/         Guides, design system, audits, and history
```

## Getting started

Follow [docs/getting-started.md](docs/getting-started.md). In short:

```sh
bun install
bun run dev        # API on http://localhost:4000, web on http://localhost:4001
```

Local dev needs a Cloudflare account and the Alchemy profile described in that guide. You can also run
Invite Me on your own Cloudflare account: see [docs/deployment.md](docs/deployment.md).

## Documentation

- [docs/README.md](docs/README.md): index of all docs
- [docs/getting-started.md](docs/getting-started.md): set up a dev environment
- [docs/architecture.md](docs/architecture.md): how the parts fit together
- [docs/deployment.md](docs/deployment.md): CI, production secrets, and deploys
- [docs/presets.md](docs/presets.md): how designs are built and how to add one
- [DESIGN.md](DESIGN.md) and [docs/design-system/](docs/design-system/): the visual system
- [brand/](brand/README.md): the logo, patterns and pictures, and how to use them
- [CONTRIBUTING.md](CONTRIBUTING.md): how to contribute
- [CHANGELOG.md](CHANGELOG.md): what changed

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Please follow the
[Code of Conduct](CODE_OF_CONDUCT.md). To report a security problem, follow [SECURITY.md](SECURITY.md) and
do not open a public issue.

## Who built which design

| Design | Built by |
|---|---|
| Traditional Golden Caller, Dumbara, Sandakada, Mal Uyana, Beira Dusk, Ceylon Block Print, Sanni Tiles, Poppy Press, Palace Doors, Jambu, Cheers, Papare, Podi Aliya, Ribbon Cake, Bow, Little Racer | [Tenuka Omaljith](https://tenu22.dev) |
| Ran Poruwa, Nelum, Mayura Raathri | [Avishka Madushan](https://github.com/avishkamadushan4338) |
| Field, Kite, Bloom, Handa | [Sethun](https://www.instagram.com/designedbysethun/) |

## Licence

Invite Me is free software, licensed under the
[GNU Affero General Public License v3.0 or later](LICENSE) (AGPL-3.0-or-later).

In plain terms:

- You can use, study, change and share the code, including for commercial purposes.
- If you distribute a modified version, you must share its source under the same licence.
- If you run a modified version as a network service that other people use, you must
  offer those users the source of your modified version. This is the part that differs
  from the plain GPL.
- The software comes with no warranty.

This summary is not legal advice. The licence text in [LICENSE](LICENSE) is what applies.

The artwork in some designs has its own licence. Each design's `CREDITS.md`, in
[apps/web/src/presets/](apps/web/src/presets/), names its sources.

The components in [packages/ui/src/beui/](packages/ui/src/beui/) come from [beUI](https://beui.dev) by
Saurabh Chauhan, under the [MIT licence](packages/ui/src/beui/LICENSE).

Copyright (C) 2026 [Tenuka (Tenu22)](https://github.com/Tenuka22)
