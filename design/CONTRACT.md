# Design files: build contract

Static HTML design for Invite Me. Every file opens straight in a browser (file://), no build step.

## World

White paper, ink-grey type (Manrope), two flat signal colours (sky blue `--sky`, leaf green `--leaf`) and soft grey **reply bars** that rise as families answer. Black pills for actions and the centred dark nav pill. Big colour panels (`.panel.sky`, `.panel.leaf`, `.panel.mist`, `.panel.soft-leaf`) with tight, large headings. Every guest party has a **box number** (`.box-no`, e.g. `Box 4821`): their private link. The heavy wide wordmark (`.wordmark`, Archivo 900 wide) is used only for the brand and box numbers. Reference: `screens/landing.html` (read it first; it sets the bar).

## Files

- `tokens.css`: tokens. Never hard-code a colour, radius or shadow that a token covers.
- `ui.css`: shared components (buttons `.btn` + `.secondary/.quiet/.ghost/.danger/.light/.lg/.sm/.icon`, `.chip[aria-pressed]`, `.status.coming/.maybe/.declined/.opened/.off`, `.box-no`, `.note`, `.topbar`, `.pillnav`, `.tabbar`, `.card`, `.panel`, `.bars .b`, `.spark`, `.meter`, `.field/.control`, `.switch`, `.segmented`, `.tabs`, `.steps .step`, `.guest`, `.avatar`, `.table`, `.thumb`, `.tile`, `.scrim/.dialog`, `.sheet/.grabber`, `.menu`, `.toast/.toasts`, `.empty`, `.sk`, `.site-footer`). Do not edit it; put page layout in a `<style>` block in the page. If a shared component is missing, build it in the page and say so in your report.
- `ui.js`: icons and interactions. Icons: `<i data-i="send"></i>` (names in ui.js `P`; add `class="sm"` or `lg`). Interactions: `data-toggle-group` on a parent makes one `[aria-pressed]` child pressed; `.switch[aria-checked]` toggles; `[role=tablist]` with `[role=tab][aria-controls]` and panels `data-panel-of="<tablist id>"`; `[data-open="id"]` shows `<div id hidden data-overlay class="scrim">`; `[data-close]` hides it; `data-toast="Title|Body"` pops a toast.
- Every page: `<link rel="stylesheet" href="../tokens.css"><link rel="stylesheet" href="../ui.css">` and `<script src="../ui.js"></script>` at the end of body. Screens live in `design/screens/`.
- Real preset art: `../assets/presets/th-golden-caller-ivory.png`, `th-golden-caller-midnight.png`, `th-beira-dusk-dusk.png`, `th-beira-dusk-golden.png`, `th-ceylon-block-print-crimson.png`, `th-sanni-tiles-teal.png` (9:16 posters, 320×570) and full guest pages `p-<preset>-m.png` (390×844), `-t.png` (820×1180), `-d.png` (1440×900) for `beira-dusk`, `sanni-tiles`, `traditional-golden-caller`, `ceylon-block-print`. Never crop, round, outline or recolour preset art; it draws its own edges (`.thumb` adds only a soft shadow).

## Shells

- **Host app pages** (dashboard, invitations, new, editor, invitation, guests, presets, print): `.topbar` = brand link (`.brand.wordmark`, to `dashboard.html`) · `nav.pillnav` with Home (`dashboard.html`), Invitations (`invitations.html`), Profile (`#`), current one `aria-current="page"`, labels wrapped in `<span class="lbl">` · `.end` with `<a class="btn" href="new.html">New invitation</a>` (label `<span class="lbl">`-free; on phones it becomes a `.btn.icon` plus icon is fine). Phones: `<body class="has-tabbar">` and, before the script, `<nav class="tabbar" aria-label="App">` with Home, Invites, a `.new` plus link to `new.html`, Profile (icon-only except the current one which shows its label).
- **Public pages** (landing, sign-in): landing's topbar.
- **Guest pages** (guest invitation, RSVP): no host chrome at all; the preset owns the page. Only a one-line footer "Made with Invite Me" may appear.
- Phone primary action docks above the tab bar or at the bottom as a full-width `.btn.lg`.

## Content (sample, keep consistent)

Invitation: **Binuri & Sameera**, Saturday 23 January 2027, 9.30 am to 2.30 pm, The Kingsbury, Colombo; Poruwa ceremony 10.15 am; design Traditional Golden Caller (ivory); 40 seats invited across 32 families; 24 seats coming, 4 maybe, 3 can't come, 9 no reply; 30 links sent, 2 not sent; 38 days to go. Second invitation: **Kasun's 60th**, Sunday 14 March 2027, Galle Face Hotel, Beira Dusk, no guests yet.

Families (box numbers): Silva family (4821, 4 seats, Hall B table 4, coming, opened 25 min ago), Aunty Nirmala (4822, 2, coming, replied 2 min ago, note "We'll come early to help with the poruwa."), Nimal & Dilani Perera (4823, 2, opened no reply, 3 h ago), Mahesh Fernando (4824, 1, not sent), Aunty Kumari (4825, 1, can't come, yesterday), Kasun & Dilini (4826, 2, Hall B table 2, not opened, shared 2 days ago), Jayasinghe family (4827, 5, maybe, 1 h ago), Ravindu Fernando (4828, 1, Hall A, coming), Wickramasinghe family (4829, 3, opened, last week). Bride's side / Groom's side groups.

Statuses (word + icon + colour, always all three): Coming (`check-circle`, `.status.coming`), Maybe (`help`, `.status.maybe`), Can't come (`x-circle`, `.status.declined`), Opened, no reply (`eye`, `.status.opened`), Not opened (`mail`, `.status`), Not sent (`send`, `.status`), Link turned off (`link-off`, `.status.off`).

## Voice

Plain, warm, specific, sentence case, second person to the host, names wherever known. Buttons are a verb and an object ("Send link", "Add a family", "Download PDF"). Errors say what happened and what to do. No exclamation marks except the RSVP thank-you. No invented claims (prices, users, ratings, "free", testimonials).

## Bans

No eyebrow/kicker labels above headings, no section numbers, no gradient text, no glass cards, no side-stripe borders, no emoji as icons, no hard offset shadows, no nested cards, no identical icon-card rows, no lorem ipsum, no placeholder-only labels (every input has a visible label), no colour-only status. Tap targets ≥ 44px. Visible focus. Body text ≥ 16px on phones, nothing under 12px.

## Responsive

Every screen is one responsive page that must look designed at 1440×900, 820×1180 and 390×844. Check with:

`C:/Users/tenuk/.agents/skills/impeccable/scripts/impeccable.cmd shot design/screens/<file>.html --viewport 1440x900,820x1180,390x844 --full --out tmp-pp/shots/<file>`

Then read the PNGs (crop tall ones with ffmpeg if needed, e.g. `ffmpeg -v error -y -i in.png -vf "crop=iw:min(ih\,2400):0:0,scale=900:-1" out.png`). Fix overflow, collisions, clipped text and empty regions before you finish.
