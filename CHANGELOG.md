# Changelog

All notable changes to invite-me are listed here. The project has no tagged releases yet, so
entries are grouped by the period they describe. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Conventional Commits](CONTRIBUTING.md#commit-messages).

## Unreleased

### Added

- Command palette for hosts: press Ctrl+K (or Cmd+K), or use Search in the nav, to jump to a page, an invitation or its guest list, start a new invitation, or switch between light and dark.
- Guest list: "Export CSV" saves the guests on screen (name, seats, answer, table, private link) and "/" jumps to the search box.
- Documentation rewritten for contributors: README, getting started, architecture, deployment and presets guides.
- Contribution guide, code of conduct, security policy, issue and pull request templates.
- GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`). See [LICENSE](LICENSE).
- Four guest designs: Traditional Golden Caller, Beira Dusk, Ceylon Block Print and Sanni Tiles.

### Changed

- New "Garden" look for the whole host app and public site: white paper, forest ink, mint panels, heavy rounded headlines (Bricolage Grotesque), black pill buttons with a round arrow, soft grey cards and large rounded photographs. Light and dark themes both follow it. Guest invitation designs are unchanged.
- Photographs on the public site are CC0 images from Wikimedia Commons; sources are listed in `apps/web/public/garden/CREDITS.txt`.
- Repository docs for the old scaffold were replaced. `HANDOVER.md` was removed. The original product spec
  and app flow notes moved to `docs/history/`.

## Earlier work

These are the capabilities the app has today, described by area rather than by date.

### Hosts

- Sign in with Google or GitHub. A provider appears only when its credentials are set.
- Create and edit a card: names, date, times, venue (with a map link), host lines, RSVP contacts and house rules.
  The card has a live preview.
- Choose one of the four designs, with look options per design.
- Add guest parties with seat counts. Revoke a party's link.
- See totals for allotted, confirmed, maybe, declined and not-yet-opened seats.
- Print cards on A4, A5 or A6 sheets, in portrait or landscape, with optional cut marks, or download a PDF.
- Choose whether guests may switch to another design on their own page (`allowGuestDesign`).

### Guests

- Open a private link (`/i/<clientId>/<partyId>.<secret>`) to see their own card.
- Reply yes, maybe or no, with a head count. Replies are rate limited.
- Bad or revoked links show a generic "not available" page.
- Add the event to a calendar and open the venue from the card.

### Platform

- API on a Cloudflare Worker (Hono and oRPC), data in Cloudflare D1 through Drizzle, infrastructure with Alchemy.
- Deploys from GitHub Actions on pushes to `master`, after type checks and API tests.
- Design tokens and a shared component library in `packages/ui`, with a style guide at `/design-system`.

### Known gaps

- Co-hosts are not built. The database table exists, and the screen says "coming soon".
- Email one-time codes are not wired to sign-in. The sender exists behind a flag that is off.
- Guests cannot be edited or removed one by one. A party can only be revoked.
- Presets have no automated visual tests. Check them by hand.
