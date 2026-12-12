---
name: Invite Me (host app)
description: A calm, warm, traditional-but-premium app for couples to build and send wedding invitations.
colors:
  background: "oklch(0.975 0.014 85)"
  surface: "oklch(0.99 0.008 85)"
  surface-raised: "oklch(0.997 0.004 85)"
  border: "oklch(0.9 0.02 75)"
  border-strong: "oklch(0.62 0.03 60)"
  text: "oklch(0.26 0.035 40)"
  text-muted: "oklch(0.47 0.03 50)"
  text-placeholder: "oklch(0.52 0.025 50)"
  primary: "oklch(0.54 0.16 35)"
  primary-hover: "oklch(0.49 0.16 35)"
  primary-foreground: "oklch(0.985 0.01 85)"
  primary-soft: "oklch(0.94 0.03 55)"
  accent-gold: "oklch(0.66 0.11 85)"
  accent-gold-text: "oklch(0.5 0.09 80)"
  success: "oklch(0.45 0.1 150)"
  warning: "oklch(0.48 0.11 70)"
  danger: "oklch(0.5 0.17 27)"
  focus-ring: "oklch(0.45 0.13 35)"
typography:
  display:
    fontFamily: "Fraunces Variable, Fraunces, ui-serif, Georgia, serif"
    fontSize: "clamp(1.75rem, 1.5rem + 1vw, 2.25rem)"
    fontWeight: 450
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  section:
    fontFamily: "Fraunces Variable, Fraunces, ui-serif, Georgia, serif"
    fontSize: "1.375rem"
    fontWeight: 450
    lineHeight: 1.25
  body:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, Noto Sans Sinhala, Noto Sans Tamil, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.35
rounded:
  pill: "9999px"
  xl: "0.875rem"
  2xl: "1.25rem"
  3xl: "1.75rem"
spacing:
  gutter-mobile: "16px"
  gutter-desktop: "24px"
  header-mobile: "56px"
  header-desktop: "64px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 20px"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    height: "44px"
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    height: "48px"
  card:
    backgroundColor: "{colors.surface-raised}"
    rounded: "{rounded.2xl}"
  dialog:
    backgroundColor: "{colors.surface-raised}"
    rounded: "{rounded.3xl}"
---

# Design system: Invite Me (host app)

<!-- impeccable:design-map -->
Name: Invite Me (host app)
Colors: background oklch(0.975 0.014 85), surface oklch(0.99 0.008 85), surface-raised oklch(0.997 0.004 85), border oklch(0.9 0.02 75), border-strong oklch(0.62 0.03 60), text oklch(0.26 0.035 40), text-muted oklch(0.47 0.03 50) (+11 more in the frontmatter)
Fonts: Fraunces Variable (display, section); Inter Variable (body, label)
Spacing: gutter-mobile 16px, gutter-desktop 24px, header-mobile 56px, header-desktop 64px
Radius: pill 9999px, xl 0.875rem, 2xl 1.25rem, 3xl 1.75rem
Don't:
- Don't use hover-only controls, placeholder-only labels, or colour-only status.
- Don't add fixed bars or padding hacks in pages; the shell owns them.
- Don't add a second card renderer, or re-lay-out the artwork per size.
- Don't use radii, shadows or type sizes outside the scales above.
Do:
- Do give each screen one primary action; do move everything else into a menu, dialog or "More options".
- Do toast every mutation, with Undo where it can be undone.
- Do keep copy short, friendly and in sentence case ("Add guest").
Map: apps/web/src/styles/tokens.css
Map: apps/web/src/components/host-shell.tsx
Map: apps/web/src/components/ui/
Map: apps/web/src/components/invitation-card.tsx
Full: .impeccable/design-full.md (read a section when you need its detail)
