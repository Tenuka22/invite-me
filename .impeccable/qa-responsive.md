# Responsive + guest sweep (report only)

Date 2026-12-13, snapshot taken after 15:00 (after the Add guest reset, focus, toast, row-menu share and pluralisation fixes landed, see "Earlier findings re-checked"). Chrome (headless, CDP) on a private stack: vite :3011 against a stateful mock API :3010; no source edited. The mock switches the guest card's preset by party id (`/i/c1/golden1.S`, `beira1`, `ceylon1`, `sanni1`; `bad1` = closed link), so no real token was used or printed.
Viewports: **1920x1080, 1280x800, 834x1112 (portrait), 1112x834 (landscape), 390x844, 320x640**. Screenshots: `.impeccable/screens/qa-responsive/<state>-<width>.png` (full page for host pages, viewport for guest and dialog states; in full-page images fixed bars appear mid-page, that is a capture artifact).
Other workers were editing the landing, new, editor and print pages while this ran; an early pass (different code at different times) was discarded and everything below is from one consistent second pass, with three states re-run alone because they timed out under parallel load (not defects).

Checks per state: horizontal overflow (`scrollWidth - innerWidth`), visible text under 12 px (host: all text; guest: all text incl. card art), interactive elements under 44x44 px, fixed bars covering content (at rest and at end of scroll: clearance between last content and the bottom bar), broken images / blank iframes at 3 s (and again at 8 s), console errors / failed requests. Guest states: card, RSVP sheet, info sheet (map tiles counted).

## Results: route x width

Legend: `ok` = no issue. `tap N` = N controls under 44 px. `txt<12` = visible text under 12 px. `blank@3s` = a card thumbnail iframe was still empty at 3 s (all filled by 8 s). Overflow was 0 in every cell; no console errors or failed requests in any cell (the only non-2xx is the deliberate HTTP 404 of the 404 page).

| State | 1920 | 1280 | 1112x834 | 834 | 390 | 320 |
|---|---|---|---|---|---|---|
| landing | ok | ok | ok | ok | ok | ok |
| login | ok | ok | ok | ok | ok | ok |
| home | blank@3s | blank@3s | ok | ok | ok | ok |
| invitations | tap 1 | ok | tap 1 | tap 1 | tap 1 | tap 1,blank@3s |
| new | ok | ok | ok | blank@3s | ok | ok |
| edit | tap 9 | tap 9 | tap 9 | ok | blank@3s | ok |
| manage | ok | ok | ok | ok | ok | ok |
| addguest | ok | ok | ok | ok | tap 5 | tap 5 |
| print | tap 1 | tap 1 | tap 1 | tap 1 | tap 1 | tap 1 |
| profile | ok | ok | ok | ok | ok | ok |
| notfound | ok | ok | ok | ok | ok | ok |
| guest-closed | ok | ok | ok | ok | ok | ok |
| guest-golden-card | ok | ok | ok | ok | ok | ok |
| guest-golden-rsvp | ok | ok | ok | ok | ok | ok |
| guest-golden-info | tap 3 | tap 3 | tap 3 | tap 3 | tap 3 | tap 3 |
| guest-beira-card | ok | ok | txt<12 | ok | txt<12 | txt<12 |
| guest-beira-rsvp | ok | ok | ok | ok | ok | ok |
| guest-beira-info | tap 3 | tap 3 | tap 3 | tap 3 | tap 3 | tap 3 |
| guest-ceylon-card | ok | ok | ok | ok | ok | ok |
| guest-ceylon-rsvp | ok | ok | ok | ok | ok | ok |
| guest-ceylon-info | tap 3 | tap 3 | tap 3 | tap 3 | tap 3 | tap 3 |
| guest-sanni-card | ok | ok | ok | ok | ok | ok |
| guest-sanni-rsvp | ok | ok | ok | ok | ok | ok |
| guest-sanni-info | tap 3 | tap 3 | tap 3 | tap 3 | tap 3 | tap 3 |
| edit-enlarge | n/a (preview is inline) | n/a | n/a | blank@3s | ok | ok |

Bottom-bar clearance (scrolled to the end; space between last content and the fixed bar, px): home, invitations, new, edit, manage, print, profile at 1280, 834, 390 and 320 all measured 31 to 44 px or the page does not scroll; no content is trapped under the tab bar or the action bar at any width. "Covered at rest" hits in the raw data are only items sitting below the fold behind the action bar or tab bar, which scroll into view; not counted as defects.

## Reduced motion (guest page, 390 px, `prefers-reduced-motion: reduce` emulated)

Method: `document.getAnimations({subtree:true})` and computed `animation-name` / `transition-duration` on `.stage-art` and every descendant, 1.8 s and 3.3 s after load, normal vs reduced.

| Preset | Normal: running animations / transform ones / infinite | Reduced: running / transform / infinite | `.stage-art` animation after reduce |
|---|---|---|---|
| golden | 33 -> 1 / 1 -> 1 / 1 (`gc-spin` mandala, endless) ; 254 elements with CSS transitions | 2 -> 0 / 0 / 0 ; 0 transitioning elements | `stage-fade` (opacity only) |
| beira | 0 / 0 / 0 (reveal already finished) ; `stage-reveal` set | 0 / 0 / 0 | `stage-fade` |
| ceylon | 0 / 0 / 0 ; `stage-reveal` | 0 / 0 / 0 | `stage-fade` |
| sanni | 0 / 0 / 0 ; `stage-reveal` | 0 / 0 / 0 | `stage-fade` |

**PASS: with reduced motion no transform animation runs and nothing loops.** `stage.css` replaces the artwork entrance with a 600 ms opacity fade (`.stage-art > *`), the bar with a 300 ms fade, kills the golden mandala spin, and zeroes transition durations inside `.stage`, `.stage-sheet`, `.tour`. Not tested: the RSVP and info bottom sheets' own open animation (Motion, JS-driven) under reduced motion.

## Ranked defects

None block use. Ordered by effect on real users (phone first).

1. **Desktop editor section nav targets are 32 px tall (Medium).** `/invitations/<id>/edit` at 1112, 1280, 1920: the left rail links Names, Date & time, Venue, Hosts, Wording, Event schedule, Greetings, Design & look, Rules measure 144-160 x 32 px (9 of 30 controls). Repro: open the editor at 1280 wide, inspect the rail links (`tap 9` row above). Fix: min-height 44 px, or a visible 44 px hit area.
2. **Invitation title link in each list tile is 26 px tall (Medium).** `/invitations` at every width except 1280 (where the final pass measured it fine, re-check): the "Binuri & Sameera" link is 178 x 26 px; it is the one link that opens the invitation. Repro: `/invitations`, measure the tile title link. Fix: make the whole tile or the thumbnail a 44 px+ target, or pad the link.
3. **Print "Bleed and crop marks" switch is 48 x 28 px (Low-Medium).** `/invitations/<id>/print` at all widths. If only the switch (not the whole row) toggles, the target is under 44 px high. Repro: `/invitations/<id>/print`, measure the switch span.
4. **Guest map controls and attribution are tiny (Low).** Info sheet, all presets and widths: OpenStreetMap / Leaflet attribution links are 85 x 14 and 51 x 14 px, and a 22 x 22 control. Attribution must stay for the licence; only the zoom buttons and any marker need 44 px if they are used. Repro: guest page, open "More information", Details tab, measure `.leaflet-control-attribution a`. Map tiles loaded in every run (6 tiles).
5. **Beira Dusk connector "and" is 11-11.3 px (Low).** `guest-beira-card` at 1112x834, 390 and 320 (the small "and" between the two names). Everything else on all four presets is at least 12 px. Repro: `/i/<c>/<beira>`, measure the `and` span between the names.
6. **Add guest dialog radio indicators are 24 x 24 px on phones (Low).** At 390 and 320 the five age-group rows show a 24 px round indicator; the whole row is the label (56 px tall) so the effective target is fine. Repro: Add guest at 390, inspect the radio spans.
7. **Card thumbnails can be empty at 3 s on a cold dev server (Info).** 7 of about 105 host captures (home 1920 and 1280, new 834, edit 390, edit-enlarge 834, invitations 320) had an empty thumbnail iframe at 3 s; all had content by 8 s. The tan placeholder box shows meanwhile. Probably dev-server module loading; recheck on the production build before treating as a defect.
8. **Previously flagged items, still open:** the preview dialog's Close button gets focus without a visible ring on open (programmatic focus, `:focus-visible` does not match); Tab inside dialogs shows rings. "Dialog close ring" is on the other worker's list.

No defect found for: horizontal overflow (0 px everywhere, including 320), text under 12 px on host pages (none at any width), guest card text on golden, ceylon, sanni (none under 12 px), broken images (0), console errors (0), missing map tiles (0), bars hiding content (clearance at least 31 px), closed link (styled house frame at all widths), 404 page (renders, HTTP 404), RSVP and info sheets (open and usable from 320x640 to 1920x1080).

## Earlier findings re-checked (qa-host.md), after the other worker's turn

| Earlier | Now |
|---|---|
| F1 Add guest reopens on stale success panel | Fixed: reopening after Done shows the form |
| F2 focus lost after Add guest closes | Fixed: focus returns to the Add guest button |
| F3 toast covers Back link (390 print) | Fixed: Back link is topmost after Download PDF |
| F4 Share item duplicated in row menu at >=md | Fixed: 1440 menu is Show link, Print card, Revoke link |
| "0 of 1 seats" | Fixed: "1 seat" branch in `host-meter.tsx` |
| Dialog Close button without ring on open | Still open (see 8) |

## Method notes

- Scripts: `%TEMP%\invite-mock\sweep.mjs`, `rm.mjs`, `bottom.mjs`, `an.mjs`, `mock4.ts` (outside the repo).
- Services started for this run: `resp-mock` (:3010) and `resp-web` (:3011); stopped when done.
