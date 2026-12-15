# Component inventory

One library: `packages/ui/src/components` (import from `@invite-me/ui/components`). App-specific blocks live in `apps/web/src/components`. Every item below is rendered with its states on `/design-system`.

State keys: **D** default · **H** hover · **F** focus-visible · **A** active/pressed · **Dis** disabled · **L** loading · **E** error · **Em** empty. A dash means the state doesn't apply.

## Actions and status

| Component | Variants | D | H | F | A | Dis | L | E | Em | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `Button` | primary, secondary, ghost, danger (soft, never solid red), link · sizes lg 48, md 44, icon 44, compact 36 (desktop tables only) | ✓ | ✓ | ✓ | scale 0.98 | ✓ | spinner, label kept, `aria-busy` | — | — | `buttonStyles()` for router links. One primary per screen. |
| `Badge` | neutral, success, warning, danger, ceremony · md, sm | ✓ | — | — | — | — | — | — | — | Always icon + word. |
| `Kbd` | — | ✓ | — | — | — | — | — | — | — | 12px minimum. |
| `Avatar` | image, initials | ✓ | — | — | — | — | — | fallback | — | Cartoon age avatars are decorative (`alt=""`). |
| `Progress` | — | ✓ | — | — | — | — | — | — | 0% | Labelled for screen readers. |

## Forms

| Component | Variants | D | H | F | A | Dis | L | E | Em | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `Field` + `Input` / `Textarea` | default 48px, `density="compact"` 44px · read-only | ✓ | border darkens | ring | — | ✓ | — | red border + message | placeholder | Label always visible, optional marker. |
| `InputGroup` | leading / trailing adornment | ✓ | ✓ | ring on group | — | ✓ | — | ✓ | — | |
| `SearchField` | visible or hidden label | ✓ | ✓ | ✓ | — | — | — | — | clear button only when filled | Esc clears; live count "3 guests match". |
| `Select` | — | ✓ | ✓ | ✓ | open | ✓ | — | via Field | placeholder | Highlighted row sunken, selected primary with a check. |
| `DatePicker` | — | ✓ | ✓ | ✓ | open | min/max days | — | ✓ | "Choose a date" | Monday-first grid, arrows, Home/End, PageUp/PageDown, 44px days. |
| `TimeField` | — | ✓ | ✓ | ✓ | suggestions open | — | — | "Use a time like 9.30 AM" | — | Free text plus 30-minute suggestions. |
| `OtpField` | length 6 | ✓ | ✓ | ✓ | — | ✓ | — | ✓ | — | Email sign-in, behind a feature flag that is off. Paste supported. |
| `NumberField` | — | ✓ | ✓ | ✓ | — | at min/max | — | — | — | 48px steppers. |
| `RadioGroup` | rows, tiles, columns | ✓ | ✓ | ring on row | checked | ✓ | — | — | — | The whole row is the target. |
| `SegmentedControl` | — | ✓ | ✓ | ✓ | pressed = surface + border | — | — | — | — | 2–4 short options. |
| `Switch`, `Checkbox` | — | ✓ | ✓ | ring on row | checked | ✓ | — | — | — | |
| `FilterChips` | default 44px, compact 36px | ✓ | ✓ | ✓ | selected = soft fill + check | — | — | — | zero counts shown | Chips wrap and never clip. Counts are tabular. |

## Navigation and layout

| Component | Variants | D | H | F | A | Dis | L | E | Em | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `Sidebar` (+ Header, Group, Item, Footer) | expanded `--sidebar-w`, rail `--rail-w` · default, compact | ✓ | ✓ | ✓ | current = shell-active fill + `aria-current` | `aria-disabled` + "Coming soon" | — | — | — | Rail labels in tooltips. Reserved slot: Co-hosts. |
| `TopBar` + `Breadcrumbs` + `SearchTrigger` | — | ✓ | ✓ | ✓ | — | — | — | — | — | Current crumb keeps at least 12ch. Ctrl K / ⌘K after mount. |
| `BottomTabBar` + `TabBarItem` + `TabBarAction` | max 5 slots | ✓ | ✓ | ✓ | shell ink + heavier stroke | — | — | — | — | Labels always visible. Centre action is a 48px laterite disc. |
| `ActionBar` | above tabs, at the bottom, inline from md | ✓ | — | — | — | — | — | — | — | Thumb-reach primary action. The shell adds its height to `--bottom-bar-h`. |
| `CommandPalette` + `useCommandShortcut` | — | ✓ | ✓ | ✓ | highlighted row | — | — | — | "No matches. Try a guest's name or an invitation." | Arrows, Enter, Esc. |
| `Tabs` | underline (page), segmented (sheets) | ✓ | ✓ | ✓ | active | ✓ | — | — | — | Sliding 2px primary underline. |
| `Steps` | vertical, horizontal, compact ("2 of 6") | todo | ✓ | ✓ | current | — | — | step error + text | — | Not gated: every step is selectable. |
| `PageHeader` | UI title or ceremony title | ✓ | — | — | — | — | — | — | — | Breadcrumbs slot on desktop. `BackLink` (app) on phones. |
| `Collapsible`, `Accordion` | — | ✓ | ✓ | ✓ | open | — | — | — | — | "More options". |

## Lists and data

| Component | Variants | D | H | F | A | Dis | L | E | Em | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `ListRow` | link row or static row | ✓ | sunken | ✓ | selected | — | via `Skeleton` | — | — | One visible primary action + overflow menu ("More actions for Silva Family"). Title wraps to 2 lines; status sits under the meta. |
| `Table` (+ Header, Body, Row, Head, Cell, Empty, Skeleton) | default 52px, compact 44px rows | ✓ | row sunken | sortable header | selected row | — | `TableSkeleton` | — | `TableEmpty` with next step | Sticky head, numeric cells right-aligned, scrolls inside its own container. Below md use `ListRow`. |
| `Meter` | ≤ 3 tones: success, warning, neutral | ✓ | — | — | — | — | — | — | all "not answered" | One unit (guests). Inline legend, full `aria-label`. |
| `Card` (+ Header, Title, Description, Content, Footer) | padding none, sm, md · interactive | ✓ | border darkens (interactive) | focus-within ring | — | — | — | — | — | Flat. Never nested. |
| `EmptyState` | icon or moonstone · center, start | ✓ | — | — | — | — | — | error copy | ✓ | Says what happened and the next step. |
| `Skeleton` | — | shimmer | — | — | — | — | ✓ | — | — | The shimmer stops under reduced motion. |
| `Moonstone`, `MoonstoneRule` | rings 3–5 · `draw` | ✓ | — | — | — | — | — | — | — | Decorative, at most one per screen. `draw` is the one delight. |

## Overlays and feedback

| Component | Variants | D | H | F | A | Dis | L | E | Em | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `Dialog` / `AlertDialog` | sm, md, lg, xl | ✓ | — | trapped | — | — | via footer button | — | — | Bottom sheet below md, centred from md. Confirm only for irreversible actions. |
| `Sheet` | snap points · hidden title | ✓ | — | trapped | swipe | — | — | — | — | Base UI Drawer: swipe down, backdrop tap or Esc to close. Used by guest RSVP and details, and by the full-height editor preview on phones. |
| `Menu` | danger item, separator | ✓ | highlight | ✓ | — | ✓ | — | — | — | |
| `Popover`, `Tooltip` | — | ✓ | — | ✓ | — | — | — | — | — | Tooltips are never the only place essential information appears. |
| `toast` / `Toaster` | success, info, error · action (Undo, Retry) | ✓ | — | ✓ | — | — | — | `role=alert` | — | Above the tab bar and action bar on phones, bottom-right from md. |

## App blocks (`apps/web/src/components`)

| Block | Purpose | States |
|---|---|---|
| `InvitationThumb` (+ `presets/*/thumb.tsx`) | Static 9:16 poster per preset and look, legible names, brass frame. Replaces the live-iframe thumbnails. | sm 96 / md 160 / lg 240 · long names wrap between words, never mid-word |
| `BackLink` | Phone back link (desktop uses breadcrumbs) | D, H, F |
| Guest row (composition of `ListRow` + `Badge` + `Menu`) | One action: **Send link** (WhatsApp share sheet on phones, copy on desktop) + overflow (copy, edit, turn off link) | statuses: Coming, Undecided, Not coming, No answer, Not sent |
| Editor preview (composition of `Sheet` + the live card) | Full-height preview on phones (snap 0.92) | open, closed |
