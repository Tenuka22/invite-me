# Accessibility spec

Applies to every host screen and every shared primitive. Guest pages follow the same rules inside their preset artwork. Target: WCAG 2.2 AA.

## Contrast

All text pairs below were computed from the OKLCH tokens in `packages/ui/src/styles/globals.css` (WCAG relative luminance, sRGB gamut-clipped). `tools/contrast.mjs` gives wrong numbers for OKLCH input, so don't use it until it is fixed.

| Pair (light) | Ratio | Pair (dark) | Ratio |
|---|---|---|---|
| text on background | 16.4 | text on background | 15.5 |
| text-muted on surface / background / sunken | 7.3 / 6.9 / 6.4 | text-muted on surface / background / raised | 7.5 / 8.0 / 6.9 |
| text-placeholder on surface / sunken | 5.9 / 5.2 | text-placeholder on surface / raised | 6.0 / 5.6 |
| primary (as text/link) on background | 5.9 | primary on background | 7.1 |
| primary-foreground on primary | 6.1 | primary-foreground on primary | 7.2 |
| success / warning / danger on their soft fills | 6.1 / 4.7 / 5.6 | same | 6.8 / 7.0 / 5.5 |
| ceremony-text on ceremony-soft | 5.7 | same | 7.8 |
| border-strong (control outline) on surface / background / sunken | 3.9 / 3.6 / 3.4 (non-text, ≥ 3) | border-strong on surface / background / raised | 3.6 / 3.8 / 3.3 |

Exception: `--ceremony` (old-gold hairline) is 2.2:1 in light mode. It is decorative only (frames and ornament). It never carries text or meaning, and whatever it frames has its own label.

## Targets and layout

- Touch targets are at least 44×44px on mobile and tablet. The `compact` density (36px) is allowed only for desktop tables and sidebars with a fine pointer.
- Visually small controls (chip close, inline icon buttons) enlarge their hit area with a `before:` pseudo-element.
- Thumb reach: the primary action on mobile sits in the bottom 25% of the screen (`ActionBar`, tab bar centre action).
- Reflow: every screen works at 320px CSS width and at 200% zoom on a 1280px window without horizontal scrolling, except inside tables, which scroll within their own container. Text never sits in fixed-height boxes, and titles wrap instead of truncating (except breadcrumbs, which keep at least 12ch of the current page).
- Text: nothing below 12px (caption). Body is 16px, secondary is 14px. Sinhala gets taller line heights through `:lang(si)`, and the host shell sets `lang` from the account's language.

## Focus and keyboard

- A visible focus ring on everything focusable: 2px `--focus-ring` (Bawa green), 2px offset. It is never removed; label-wrapped controls show it on the wrapper with `has-[:focus-visible]`.
- Desktop keyboard path: skip link → top bar (search / command palette, account) → sidebar groups → page header actions → content. Tab order follows the visual order.
- Command palette: Ctrl/⌘ K anywhere, arrow keys move, Enter runs, Esc closes, and focus returns to the trigger.
- Menus, selects, date picker, tabs: Base UI roving focus. The date grid supports arrows, Home/End and PageUp/PageDown.
- Sheets and dialogs trap focus, close on Esc, and return focus to their opener. Sheets also close by swipe or backdrop tap.
- Tables: sortable headers are buttons with `aria-sort`. The row's primary action is reachable by Tab, and the overflow menu has a named trigger ("More actions for Silva Family").

## Screen readers

- One `h1` per page. Landmarks: `header`, `nav` ("Main", "Breadcrumb"), `main#main`.
- Icon-only buttons have an `aria-label`. Icons are `aria-hidden`.
- Status is never colour alone: icon + word in `Badge`, and the meter has a full text summary (`role="img"` + `aria-label`) plus a visible text legend.
- Async results are announced: toasts (`status`, or `alert` for errors), search result counts (`aria-live="polite"`), the autosave state ("Saving…", "Saved").
- Form fields have visible labels linked to their descriptions and errors. Errors say how to fix the problem.
- Guest avatars are decorative (`alt=""`) because the name is always printed next to them.

## Motion

- `prefers-reduced-motion: reduce` makes every transition and animation instant and stops the skeleton shimmer. Sheets still open, without the slide.
- Motion is never the only signal of a change: every animated state change also changes text or an icon.
- Nothing autoplays sound. Preset music starts only from a guest's tap.

## Colour scheme

- Dark mode is host-only (the `.dark` class from the host shell) and was checked with the same pairs as above. Guest routes never get the class.
- `color-scheme` is set per mode, so native controls, scrollbars and autofill match.

## How we check

- Contrast: the token table above, recomputed whenever a token changes.
- Per screen in Phase 4: keyboard-only pass, VoiceOver/TalkBack basics, 200% zoom at 1280px, 320px width, and Sinhala sample strings at 360, 390, 768, 1024, 1440 and 1920px.
