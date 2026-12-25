# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Hosts:** a bride and/or groom in Sri Lanka building their wedding invitation on a phone, with or without an account. They add guests one party at a time (single, couple, group) and send each party its own link.
- **Guests:** relatives and friends opening their personal link, mostly by tapping it in WhatsApp on a phone; some open it on a desktop. Ages range from teens to older family. When adding a guest the host records an age group (teen, adult, 40s, elder, family) so the page can address them suitably.

## Product Purpose

Let a couple go from nothing to a shareable, personal wedding invitation in minutes, and see who opened it and who is coming. Success: every guest understands who is inviting them, to whose wedding, when and where, and answers the RSVP without help.

## Positioning

Each guest party gets its own unguessable link that shows only what concerns them (how they are invited, seat, notes), built from a designed preset rather than a template form.

## Operating Context

Links travel through WhatsApp. Guests read on small phones, often outdoors or in bright rooms, and some are older readers. Hosts work from the dashboard: guests list with live open/RSVP meter, and the card editor.

## Capabilities and Constraints

- Presets live in `apps/web/src/presets/<preset>/`; each preset owns its guest page, its look options, and its editor fields. Golden Caller stays; new presets are added beside it.
- Venue location: the host pastes a Google Maps link; the guest page shows a map from it and an "Open in Google Maps" action. Map tiles are free OpenStreetMap tiles via Leaflet (as in the school-admissions project).
- Languages: guest pages are in English or Sinhala, set per guest and switchable on the page. The host app is English only; Tamil is not translated.
- Email sign-in (a one-time code) turns on by itself when the deployment can send email. Google and GitHub sign-in turn on the same way.
- An invitation has one owner, who can let partners in with a link that works once and lasts 7 days. Partners can do everything except delete the invitation or manage who has access.
- Dark mode is for hosts only. Guest pages never go dark.
- No photos on the guest page. Most designs use geometry, pattern and type only; the painted designs (Ran Poruwa, Nelum, Mayura Raathri) are built on picture illustrations that move.
- Calm, quiet background music per preset is allowed; it must never autoplay with sound before the guest chooses it.
- Guest pages carry no InviteMe branding except a small footer (InviteMe, "Built by Tenu22").

## Brand Commitments

Sri Lankan heritage references the user chose for the new invitation: the moonstone (sandakada pahana), Gangaramaya temple at dusk, the Geoffrey Bawa trail poster (laterite red, lime-washed white, tropical green, editorial serif), and the red-and-white Kolam/Raksha dance costume.

- **Tone:** warm, calm, traditional-but-premium. The host app should feel like a finished consumer app, not a form-heavy tool.
- **Anti-references:** wizard-heavy forms, and cold admin panels. The host app may use dashboard structure (sidebar, top bar, command palette, dense tables) on tablet and desktop, but its tokens, copy and ornament must still feel like an invitation product. This rule covers the host app only; guest pages stay ceremonial.
- **Locked visual identity (host app, v9 "Paper and betel"):** white paper on pale chunam, one light, keys that press in, one areca-red action, and a betel leaf for every seat. See DESIGN.md.
- **Locked visual identity (guest pages):** each preset keeps its artwork, fonts and serif display. Existing card artwork (Golden Caller, Beira Dusk, Mandala and the other presets) stays as it is.

### Changes in v9 (2026-12-25)

| Rule | Was | Now | Why | Status |
|---|---|---|---|---|
| Direction | "The sheaf": flat colour fields, heavy condensed headlines | "Paper and betel": quiet paper, real light on things people touch | Owner asked for a calm, tactile app as premium as the cards | Requested by owner |
| Opening a link | Straight to the card | The family's envelope first, one tap to open; skipped once they have answered | Owner asked for the feeling of receiving a real invitation | Requested by owner |

### Changes in v8 (2026-12-23)

| Rule | Was | Now | Why | Status |
|---|---|---|---|---|
| Direction | "Garden" in the app, "Reply bars" in the design files | "The sheaf": one betel leaf per seat | Betel is how close family are traditionally invited, so the symbol belongs to this product | Approved by owner |
| Languages | English and Sinhala | English only for now | Owner's call; the Sinhala fonts stay in the stack | Approved by owner |

### Changes in v5 (2026-12-15)

| Rule | Was | Now | Why | Status |
|---|---|---|---|---|
| Direction | "Colombo Fort timetable" (blue shell, ticket rows) | "Lime-washed verandah" from the owner's InviteMe Design System file | Owner supplied the design file as the source of truth | Approved by owner |
| Type | Yaldevi + Abhaya Libre + Barlow Condensed | Noto Sans (+ Sinhala) + Cormorant Garamond | Per the supplied design file | Approved by owner |

### Changes in v4 (2026-12-15)

| Rule | Was | Now | Why | Status |
|---|---|---|---|---|
| Host palette | Lime-wash ground, laterite primary, brass ceremony | Buff ground, railway-blue shell and primary, stamp-violet ceremony | Owner asked for a new design system; a committed shell colour replaces grey-plus-one-accent | Approved by owner |
| Figures | Yaldevi tabular numerals | Barlow Condensed for counts, seats, times | Departures-board rhythm in tables and the meter | Approved by owner |
| Guest rows | Plain list rows | Ticket rows, punched when replied | One signature move, no layout change | Approved by owner |

### Changes in v3 (2026-12-14)

| Rule | Was | Now | Why | Status |
|---|---|---|---|---|
| Anti-reference | "Dashboard-style admin UIs" were not acceptable | Dashboard structure is allowed in the host app on tablet and desktop | A host tracking many guest families needs a sidebar, dense tables and a command palette. Warmth now comes from tokens, copy and ornament instead of layout. | Approved by owner |
| Type pairing | Serif display paired with Inter | Yaldevi (UI, Latin + Sinhala) + Abhaya Libre (couple names only) in the host app | Inter has no Sinhala glyphs, so Sinhala names fall back to a different system font. Inter is also the default face of generated UIs. | Approved by owner |
| Ground | Warm ivory | Warm lime-wash (a slightly greyer ivory) | Keeps the warmth and separates the app from the ivory invitation cards it frames. | Proposed, Phase 1 |
| Gold | "Gold card accents" | Brass `ceremony` token, only on things that belong to the invitation | Gives the ceremonial accent one job, distinct from the laterite app accent. | Proposed, Phase 1 |
| Scope | One identity for everything | Host and guest identities are listed separately | The owner asked that guest pages stay untouched in spirit. | Approved by owner |

## Evidence on Hand

Sample card content in `packages/api/src/invites/card.ts` (`DEFAULT_CARD`). No real couple names, venues, photographs, or music files have been supplied; anything shown in prototypes is sample content.

## Product Principles

1. The guest's questions come first: who invites me, to whose wedding, when, where, how do I reply.
2. Personal, not generic: the page speaks to this party (name, how they are invited, seat, notes).
3. Legible for every guest, including older readers on small phones.
4. Ceremony without clutter: motion and sound are invited, never imposed.
