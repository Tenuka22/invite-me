# Host-workflow browser QA (report only)

Date 2026-12-13. Real Chrome (headless, CDP) driving real mouse/keyboard events against the dev server on :3011 with a stateful logging mock API on :3010 (every non-list oRPC call is recorded with its payload; guest secrets are redacted by the mock). Source was not edited. Widths: 1440x900 and 390x844 (mobile emulation, touch). Screenshots: `.impeccable/screens/qa/*-1440.png|*-390.png`. Clipboard and navigator.share were captured, never printed in full: copied link shape is `http://localhost:3011/i/c1/<partyId>.<redacted>` (`/i/<clientId>/<partyId>.<secret>`).
Scripts: `%TEMP%\invite-mock\s1..s7.mjs`, `lib.mjs`, `mock3.ts` (rerunnable; outside the repo).
The editor and print routes changed under me while I worked (other workers: sectioned editor with side nav and "Enlarge" on mobile, print is now a page not a dialog); results reflect the code as of the last run.

Result key: PASS = observed working with the stated oRPC payload; FAIL = defect, exact repro below; NOTE = observation, not a failure.

## Summary table (1440 / 390 identical unless noted)

| # | Check | Result | Evidence |
|---|---|---|---|
| 1.1 | New invitation: choose Beira Dusk | PASS | radio `aria-checked=true` |
| 1.2 | "Use this design" -> `invitations/create` | PASS | `{preset:"beira-dusk"}` |
| 1.3 | lands on `/invitations/<id>/edit` | PASS | both widths |
| 2.1 | Edit first name -> "Saving" -> "Saved" + `invitations/save` | PASS | `card.name1` saved; one save per pause (800 ms debounce) |
| 2.2 | Live preview updates (1440 iframe; 390 via Enlarge dialog) | PASS | iframe text contains the new name |
| 2.3 | Date picker opens, pick day 28 -> save `date:"2027-01-28"`; trigger button label updates | PASS | |
| 2.4 | Venue edit autosaves | PASS | `venueName` |
| 2.5 | Maps link -> `invitations/resolveMaps {url}` -> save with `venueGeo{lat,lng}`; "Map pinned" text | PASS | |
| 2.5b | Invalid maps link shows an error | PASS | "That link has no location in it." (mock 400; expected `bad:400`) |
| 2.6 | Open Hosts / Wording / Event schedule / Guest greetings / Design & look dialogs, Escape closes each | PASS (1440). 390: see 2.6x | no overflow in any dialog |
| 2.7 | Wording: choose "Joyfully invite you" in dialog -> Done -> autosave | PASS | `requestLine:"JOYFULLY INVITE YOU"` |
| 2.8 | Done -> back to `/invitations/<id>` | PASS | |
| 3.1 | Add guest single / couple / group | PASS | payloads: `{displayName, invitedAs, ageGroup, gender, seatLabel, rules, locale:"en", eventId}`; group adds `groupSize:6`; couple 40s -> `forties`; single teen note -> `rules` |
| 3.1s | Success panel after add ("Guest added", link, Copy link, Share, Done, Add another); "Add another" clears the form | PASS | |
| 3.1x | Reopen Add guest after Done shows an empty form | **FAIL** | see F1 |
| 3.2 | Copy link -> clipboard has guest URL, "Link copied" toast | PASS | shape above |
| 3.2b | Copy link also calls `parties/markShared {id}` | PASS | |
| 3.3 | Row More menu items: Share link, Show link, Print card, Revoke link | PASS (but see F4 at >=md) | |
| 3.3b | Share: 390 More > Share link, and 1440 Share button -> `navigator.share({title,text,url})`; text is "Dear <name>, you are invited. Your private invitation: <url>" | PASS | |
| 3.4 | Show link dialog (name, link, Close, Copy link), Escape closes | PASS | |
| 3.5 | Print card -> print dialog preselected to that guest | PASS | "Whose card: Nimal Perera" |
| 3.6 | Revoke: confirm dialog; Escape = no call; confirm -> `parties/revoke {id}`, badge "Link revoked", toast, copy/share/more actions removed | PASS | |
| 3.7 | Search narrows list; no-match empty state + "Clear search"; status chip filter "Link revoked" | PASS | |
| 3.8 | Preview dialog (button `Open full preview` >=lg, `Preview` <lg), Escape closes | PASS | |
| 4.1 | Invitations tile menu: Print or PDF, Duplicate, Delete | PASS | |
| 4.2 | Print or PDF -> `/invitations/<id>/print` | PASS | |
| 4.3 | Duplicate -> `invitations/create {preset}` then `invitations/save {id:<new>, card:<copy>}`, toast "Invitation duplicated" | PASS | |
| 4.4 | Delete: AlertDialog, Escape cancels (no call), confirm -> `invitations/remove {id}`, toast | PASS | |
| 5.1 | Print studio: A4 -> label "A4 poster", "210 x 297 mm"; Landscape -> label updates; preview does not spill | PASS | |
| 5.2 | Bleed and crop marks switch toggles (`aria-checked` false -> true) | PASS | |
| 5.4 | Print -> `window.print()` called once | PASS | |
| 5.5 | Download PDF -> `POST /api/print-pdf`, `application/json`, body keys `size, landscape, marks, card, parties`; UI "Your PDF is ready" | PASS | mock returned a stub PDF |
| 5.6 | Back to invitation returns to manage | PASS at 1440; **FAIL at 390** | see F3 |
| 6.1 | Tab through manage page: every stop (34) shows a focus indicator, each scrolls into view; order is skip link, header nav, New invitation, back, Add guest, Edit card, More, "What do these mean?", search, chips, per row Copy / Share (1440) / More, then preview and Print | PASS | |
| 6.2 | Add guest dialog by keyboard: Enter opens, first focus lands in Name, Tab trapped (16 tabs), Escape closes | PASS | |
| 6.2g | Focus returns to the Add guest button after the dialog closes | **FAIL** | see F2 |
| 6.3 | Row menu: Enter opens, ArrowDown moves between items, Escape closes and returns focus to the trigger | PASS | |
| 6.4 | Preview dialog: focus moves inside (Close), Escape closes | PASS (see N2) | |
| 7 | Console errors / failed requests / horizontal overflow on `/`, `/invitations`, `/invitations/new`, `/invitations/<id>`, `/edit`, `/print`, `/profile`, `/login` (redirects to `/invitations` when signed in), `/nope`, `/i/c1/bad` at both widths | PASS | zero console errors, zero failed requests, scrollWidth == innerWidth everywhere. `/nope` returns HTTP 404 by design. The only 4xx in any run is the deliberate `resolveMaps` 400. |

## Failures

**F1 (bug) Add guest dialog reopens on the previous guest's success panel.**
Repro (1440 and 390): open a manage page -> Add guest -> enter a name -> "Add guest" (success panel "Guest added ... Copy link / Share / Done / Add another") -> click **Done** (dialog closes after about 1 s) -> click **Add guest** again. The dialog shows the old "Guest added <name> now has a private link ... Done / Add another" panel (previous guest's link visible) instead of an empty form; the user must press "Add another". Expected: closing resets the dialog state. Evidence: polled dialog text 1.5 s after reopening = "Guest added Test Four now has a private link. http://..." (`add-guest-dialog.tsx` keeps its success state across close/open). Also: Done takes ~1.2 s to finish closing.

**F2 (a11y) Focus is lost after the Add guest dialog closes.** Repro: Tab to **Add guest**, press Enter, press Escape. `document.activeElement` is `body` (expected: the Add guest button). Same at both widths. Other dialogs and menus restore focus correctly (More menu -> trigger OK). The Add guest dialog is controlled by state (no Base UI trigger), so focus restoration is not wired.

**F3 (UX, 390) A toast covers the "Back to invitation" link on the print page.** Repro at 390: `/invitations/<id>/print` -> Download PDF -> the "Your PDF is ready" toast appears top-centre over the Back link (`elementFromPoint` returns the toast), so a tap on Back hits the toast; it blocks navigation until the toast leaves. Also seen on manage: "Link copied" / "Link revoked" toasts sit over the sticky header and meter (`row-menu-390.png`, `after-revoke-390.png`).

**F4 (UX, >=md) Row More menu repeats "Share link".** At 1440 the menu items are Share link, Show link, Print card, Revoke link, although a Share button sits next to it. `guest-row.tsx` now hides the menu item with `@md:hidden` (a container query); the menu is portalled outside the container so the rule never applies. Expected: the Share item only below md.

## Notes (not failures)

- N1 Editor mobile: Escape on the Design & look dialog once failed to close within 500 ms at 390 (2.6e) but closed on every isolated retry (3 of 3); likely close-animation timing in my script. Not reproducible.
- N2 The first focus on a dialog's Close button (preview dialog) shows no focus ring (programmatic focus, no `:focus-visible`); keyboard Tab inside dialogs shows rings on every stop.
- N3 Early in the session the live-preview iframe threw `ReferenceError: floating is not defined (presets/fit.ts:55)` while another worker was editing `fit.ts`; gone on later runs. Re-check after the presets work lands.
- N4 Meter headline pluralises badly for one seat: "0 of 1 seats confirmed".
- N5 Revoked guests lose every row action (including Show link and Print); there is no way to remove or restore a revoked guest from the list.
- N6 Add guest dialog on 390 with a Group party (5 avatar rows) is tall; the dialog header/description are sticky and clip the content that scrolls under them (`addguest-group-390.png`).
- N7 Editor on 390: the sticky preview strip ("Enlarge") sits flush against the "Names" heading with no gap (`edit-390-dbg-390.png`).
- N8 "Whose card" lists only "Blank template" when the invitation has no guests (expected); the page text says to add guests.

## Environment

Services started for this run: `web-manage2` (vite on :3011, `VITE_SERVER_URL=http://localhost:3010`) and `qa-mock2` (mock on :3010); both stopped at the end. Nothing was run on :3000/:3001.
