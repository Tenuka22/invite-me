import type { PresetId } from "@invite-me/api/invites/card";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
  Avatar,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Collapsible,
  CommandPalette,
  DatePicker,
  Dialog,
  DialogContent,
  DialogTrigger,
  EmptyState,
  Field,
  FilterChips,
  Input,
  InputGroup,
  Kbd,
  ListRow,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Meter,
  Moonstone,
  MoonstoneRule,
  NumberField,
  OtpField,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Progress,
  RadioGroup,
  SearchField,
  SegmentedControl,
  Select,
  Sheet,
  Skeleton,
  Steps,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
  Tabs,
  TabsList,
  TabsPanel,
  Textarea,
  TimeField,
  Tooltip,
  TooltipProvider,
  toast,
} from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Eye, Info, Link2, MapPin, Send, UserPlus, Users } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { StatusBadge } from "@/components/design-system/compositions";
import { SAMPLE_GUESTS } from "@/components/design-system/sample";
import { InvitationThumb } from "@/components/invitation-thumb";
import { sampleCard } from "@/presets/sample";

/**
 * The living style guide: every token and every primitive, with their states, plus the three device
 * compositions in frames of their real width. Sample content only; not linked from the app.
 */
export const Route = createFileRoute("/design-system")({
  head: () => ({ meta: [{ title: "Design system · InviteMe" }, { name: "robots", content: "noindex" }] }),
  component: DesignSystem,
});

const SECTIONS = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["space", "Space, radius, elevation"],
  ["motion", "Motion, layers, breakpoints"],
  ["actions", "Buttons and badges"],
  ["forms", "Forms"],
  ["lists", "Lists, tables, meter"],
  ["overlays", "Overlays and feedback"],
  ["invitation", "Invitation thumbnails"],
  ["frames", "Device frames"],
] as const;

function DesignSystem() {
  return (
    <TooltipProvider>
      <div className="mx-auto grid max-w-(--content-max) gap-16 px-(--gutter) py-10 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="Sections" className="hidden lg:block">
          <ul className="sticky top-8 grid gap-1">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="flex min-h-9 items-center rounded-md px-3 text-label text-text-muted no-underline hover:bg-sunken hover:text-text">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <main className="grid min-w-0 gap-20">
          <header className="grid gap-4">
            <Moonstone size={96} />
            <h1 className="font-ceremony text-display font-semibold">Lime-washed verandah design system</h1>
            <p className="max-w-[62ch] text-lead text-text-muted">
              Warm lime-wash paper, laterite-brown ink, Bawa green for action and old gold for anything ceremonial. The moonstone is the one recurring motif. Source of truth: <code className="text-label">packages/ui/src/styles/globals.css</code>.
            </p>
          </header>
          <ColourSection />
          <TypeSection />
          <SpaceSection />
          <MotionSection />
          <ActionsSection />
          <FormsSection />
          <ListsSection />
          <OverlaysSection />
          <InvitationSection />
          <FramesSection />
        </main>
      </div>
    </TooltipProvider>
  );
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="grid scroll-mt-8 gap-6">
      <div className="grid gap-1 border-b border-border pb-3">
        <h2 id={`${id}-h`} className="text-heading font-semibold">
          {title}
        </h2>
        {intro ? <p className="max-w-[68ch] text-text-muted">{intro}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Specimen({ label, note, className, children }: { label: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-3", className)}>
      <div>
        <h3 className="text-label font-semibold">{label}</h3>
        {note ? <p className="text-caption text-text-muted">{note}</p> : null}
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ colour */

const ROLES: { name: string; role: string }[] = [
  { name: "background", role: "Lime-wash paper" },
  { name: "surface", role: "Cards and panels" },
  { name: "surface-raised", role: "Popups" },
  { name: "sunken", role: "Table head, tracks" },
  { name: "border", role: "Separators" },
  { name: "border-strong", role: "Control outlines (3:1)" },
  { name: "text", role: "Ink" },
  { name: "text-muted", role: "Secondary text" },
  { name: "primary", role: "Bawa green: actions, current, focus" },
  { name: "primary-soft", role: "Selected fill" },
  { name: "ceremony", role: "Old-gold hairline (decorative)" },
  { name: "ceremony-text", role: "Old-gold text" },
  { name: "success", role: "Coming" },
  { name: "warning", role: "Undecided" },
  { name: "danger", role: "Destructive, errors" },
];

function Swatches() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      {ROLES.map((r) => (
        <li key={r.name} className="grid gap-2">
          <span aria-hidden className="h-14 rounded-md border border-border" style={{ background: `var(--${r.name})` }} />
          <span className="grid">
            <span className="text-label font-semibold">{r.name}</span>
            <span className="text-caption text-text-muted">{r.role}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const PAIRS = [
  ["Text on background", "14.6", "15.9"],
  ["Muted text on background", "6.9", "8.6"],
  ["Placeholder on raised", "5.4", "5.0"],
  ["Primary on background", "7.3", "9.3"],
  ["On-primary on primary", "7.9", "8.1"],
  ["Accent on background", "5.9", "9.8"],
  ["Success on raised", "6.2", "9.6"],
  ["Warning on raised", "5.9", "9.9"],
  ["Danger on raised", "6.6", "7.4"],
  ["Control outline on background", "3.2", "3.9"],
] as const;

function ColourSection() {
  return (
    <Section id="colour" title="Colour" intro="Semantic roles only. Light is the default; dark is for hosts and is set by the host shell. Guest pages never go dark.">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="grid gap-4">
          <h3 className="text-title font-semibold">Light</h3>
          <Swatches />
        </Card>
        <div className="dark rounded-lg border border-border bg-background p-5 text-text">
          <div className="grid gap-4">
            <h3 className="text-title font-semibold">Dark (hosts only)</h3>
            <Swatches />
          </div>
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Pair</TableHead>
            <TableHead numeric>Light</TableHead>
            <TableHead numeric>Dark</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PAIRS.map(([pair, l, d]) => (
            <TableRow key={pair}>
              <TableCell>{pair}</TableCell>
              <TableCell numeric>{l}:1</TableCell>
              <TableCell numeric>{d}:1</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  );
}

/* ------------------------------------------------------------------ type */

const SCALE = [
  ["display-lg", "40 / 1.1", "font-ceremony font-medium", "Binuri & Sameera", "බිනූරි සහ සමීර"],
  ["display", "32 / 1.15", "font-ceremony font-medium", "Binuri & Sameera", "බිනූරි සහ සමීර"],
  ["heading", "24 / 1.25", "font-semibold", "Guests", "අමුත්තන්"],
  ["title", "20 / 1.35", "font-semibold", "Who is coming", "පැමිණෙන්නේ කවුද"],
  ["lead", "18 / 1.5", "", "Every family gets its own private link.", "සෑම පවුලකටම තමන්ගේම සබැඳියක්."],
  ["body", "16 / 1.55", "", "Aunty Nirmala opened the invitation twice.", "නිර්මලා නැන්දා ආරාධනාව දෙවරක් විවෘත කළා."],
  ["label", "14 / 1.45", "font-medium", "Seats · Last activity", "ආසන · අවසන් ක්‍රියාව"],
  ["caption", "12 / 1.4", "", "Opened 11 min ago", "මිනිත්තු 11කට පෙර විවෘත කළා"],
] as const;

const TEXT = {
  "display-lg": "text-display-lg",
  display: "text-display",
  heading: "text-heading",
  title: "text-title",
  lead: "text-lead",
  body: "text-body",
  label: "text-label",
  caption: "text-caption",
} as const;
const RADIUS = { sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg", xl: "rounded-xl", full: "rounded-full" } as const;

function TypeSection() {
  return (
    <Section
      id="type"
      title="Type"
      intro="Yaldevi carries all UI in English and Sinhala on one baseline. Abhaya Libre is the ceremonial voice for couple names only. Sinhala lines get more leading automatically through :lang(si). Sinhala samples need a native speaker's review."
    >
      <div className="grid divide-y divide-border rounded-lg border border-border bg-surface">
        {SCALE.map(([token, metrics, cls, en, si]) => (
          <div key={token} className="grid gap-2 p-4 md:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-6">
            <div>
              <p className="text-label font-semibold">text-{token}</p>
              <p className="text-caption text-text-muted">{metrics}</p>
            </div>
            <p className={cn(TEXT[token], cls)}>{en}</p>
            <p lang="si" className={cn(TEXT[token], cls)}>
              {si}
            </p>
          </div>
        ))}
      </div>
      <p className="text-label text-text-muted">
        Tamil is ready in the stack (Noto Sans Tamil, loaded only when Tamil text appears):{" "}
        <span lang="ta" className="text-text">
          உங்களை அன்புடன் அழைக்கிறோம்
        </span>
      </p>
    </Section>
  );
}

/* ------------------------------------------------------------------ space, radius, elevation */

function SpaceSection() {
  const steps = [1, 2, 3, 4, 6, 8, 12, 16];
  return (
    <Section id="space" title="Space, radius, elevation" intro="A 4px base. One radius scale, chosen by what the thing is. Flat by default; only overlays and sheets cast a shadow.">
      <div className="grid gap-8 lg:grid-cols-3">
        <Specimen label="Spacing (4px base)" note="Gutter 16 / 24 / 32 by breakpoint">
          <ul className="grid gap-2">
            {steps.map((s) => (
              <li key={s} className="flex items-center gap-3">
                <span className="w-10 text-caption tabular-nums text-text-muted">{s * 4}px</span>
                <span className="h-3 rounded-sm bg-primary" style={{ width: `${s * 4}px` }} />
              </li>
            ))}
          </ul>
        </Specimen>
        <Specimen label="Radius" note="sm badges · md controls · lg cards · xl sheets · full round things">
          <div className="flex flex-wrap gap-3">
            {(["sm", "md", "lg", "xl", "full"] as const).map((r) => (
              <div key={r} className="grid justify-items-center gap-1">
                <span className={cn("size-14 border border-border-strong bg-surface", RADIUS[r])} />
                <span className="text-caption text-text-muted">{r}</span>
              </div>
            ))}
          </div>
        </Specimen>
        <Specimen label="Elevation" note="Border, overlay, sheet. Nothing else.">
          <div className="grid gap-3">
            <div className="rounded-lg border border-border bg-surface p-3 text-label">Flat: card, table, panel</div>
            <div className="rounded-lg border border-border bg-surface-raised p-3 text-label shadow-overlay">Overlay: menu, popover, toast</div>
            <div className="rounded-t-xl border border-b-0 border-border bg-surface-raised p-3 text-label shadow-sheet">Sheet: bottom sheet</div>
          </div>
        </Specimen>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ motion, z, breakpoints */

function MotionSection() {
  const [on, setOn] = useState(false);
  return (
    <Section id="motion" title="Motion, layers, breakpoints" intro="Motion confirms a change; it never decorates. With reduced motion every transition is instant.">
      <div className="grid gap-8 lg:grid-cols-3">
        <Specimen label="Durations and easing">
          <ul className="grid gap-1 text-label">
            <li>fast 120ms · hover, press</li>
            <li>base 200ms · menus, tab underline</li>
            <li>slow 280ms · dialogs, toasts</li>
            <li>sheet 420ms · ease-sheet, follows the finger</li>
          </ul>
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => setOn((v) => !v)}>
              Move
            </Button>
            <span className="relative h-11 flex-1 rounded-md bg-sunken">
              <span
                aria-hidden
                className={cn("absolute top-1.5 left-1.5 size-8 rounded-md bg-primary transition-transform duration-(--duration-slow) ease-out", on && "translate-x-[calc(100%+4rem)]")}
              />
            </span>
          </div>
          <Moonstone size={96} draw key={String(on)} />
          <p className="text-caption text-text-muted">The one delight: rings trace in when a link is sent or an RSVP arrives.</p>
        </Specimen>
        <Specimen label="Layers (z-index)">
          <ul className="grid gap-1 text-label tabular-nums">
            <li>10 sticky · table headers</li>
            <li>20 header · top bar</li>
            <li>30 nav · tab bar, action bar, sidebar</li>
            <li>40 overlay · backdrops</li>
            <li>50 modal · dialogs, sheets, palette</li>
            <li>60 popover · menus, selects</li>
            <li>70 toast</li>
            <li>80 tooltip</li>
          </ul>
        </Specimen>
        <Specimen label="Breakpoints">
          <ul className="grid gap-1 text-label">
            <li>Mobile &lt; 768px · tab bar, sheets, feed rows</li>
            <li>Tablet 768–1023px · icon rail, top bar</li>
            <li>Desktop ≥ 1024px · sidebar, context bar, tables</li>
          </ul>
        </Specimen>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ actions */

const FORCED = {
  hover: { primary: "bg-primary-hover", secondary: "bg-sunken", ghost: "bg-sunken", danger: "bg-danger-soft/70", link: "underline" },
  focus: "outline-2 outline-offset-2 outline-focus-ring",
  pressed: "scale-[0.98]",
} as const;

function ActionsSection() {
  const variants = ["primary", "secondary", "ghost", "danger", "link"] as const;
  const labels = { primary: "Send link", secondary: "Preview", ghost: "Cancel", danger: "Turn off link", link: "What do these mean?" };
  return (
    <Section id="actions" title="Buttons and badges" intro="Hover, focus and pressed are forced here so they show in a screenshot; in the app they come from the pointer and keyboard.">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[46rem] border-separate border-spacing-y-3 text-left">
          <thead>
            <tr className="text-caption text-text-muted">
              {["Variant", "Default", "Hover", "Focus", "Pressed", "Disabled", "Loading"].map((h) => (
                <th key={h} className="pr-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variants.map((v) => (
              <tr key={v}>
                <th className="whitespace-nowrap pr-4 text-label font-semibold">{v}</th>
                <td className="pr-4">
                  <Button variant={v}>{labels[v]}</Button>
                </td>
                <td className="pr-4">
                  <Button variant={v} className={FORCED.hover[v]}>
                    {labels[v]}
                  </Button>
                </td>
                <td className="pr-4">
                  <Button variant={v} className={FORCED.focus}>
                    {labels[v]}
                  </Button>
                </td>
                <td className="pr-4">
                  <Button variant={v} className={FORCED.pressed}>
                    {labels[v]}
                  </Button>
                </td>
                <td className="pr-4">
                  <Button variant={v} disabled>
                    {labels[v]}
                  </Button>
                </td>
                <td className="pr-4">{v === "link" ? <span className="text-caption text-text-muted">n/a</span> : <Button variant={v} loading>{labels[v]}</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-8 md:grid-cols-3">
        <Specimen label="Sizes" note="lg 48 (phone primary) · md 44 · icon 44 · compact 36 (desktop tables only)">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="lg" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />}>
              Add guest
            </Button>
            <Button>Save</Button>
            <Button variant="secondary" size="icon" aria-label="Copy link">
              <Copy className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
            <Button variant="secondary" size="compact">
              Copy link
            </Button>
          </div>
        </Specimen>
        <Specimen label="Badges" note="Always an icon and a word">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status="coming" />
            <StatusBadge status="undecided" />
            <StatusBadge status="not-coming" />
            <StatusBadge status="not-answered" />
            <Badge tone="danger">Link turned off</Badge>
            <Badge tone="ceremony">Draft</Badge>
            <StatusBadge status="coming" size="sm" />
          </div>
        </Specimen>
        <Specimen label="Avatar, keys, progress">
          <div className="flex flex-wrap items-center gap-3">
            <Avatar name="Silva Family" src="/age/family-a.svg" />
            <Avatar name="Tenu Perera" />
            <span className="text-label">
              <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>
            </span>
          </div>
          <Progress value={64} label="Card details filled in">
            <span className="text-label">Card details · 64%</span>
          </Progress>
        </Specimen>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ forms */

function FormsSection() {
  const [date, setDate] = useState("2027-01-23");
  const [time, setTime] = useState("9.30 AM");
  const [otp, setOtp] = useState("");
  const [seats, setSeats] = useState(4);
  const [invitedAs, setInvitedAs] = useState("group");
  const [age, setAge] = useState("elder");
  const [reminders, setReminders] = useState(true);
  const [notes, setNotes] = useState(false);
  const [query, setQuery] = useState("Silva");
  const [chip, setChip] = useState("all");
  const [meal, setMeal] = useState<string | null>("veg");
  return (
    <Section id="forms" title="Forms" intro="Labels are always visible. Errors say how to fix the problem. Controls are 48px on phones.">
      <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
        <Specimen label="Text field states">
          <Field label="Family or guest name">
            <Input placeholder="e.g. Silva Family" />
          </Field>
          <Field label="Family or guest name" description="Focused">
            <Input defaultValue="Aunty Nirmala" className={FORCED.focus} />
          </Field>
          <Field label="Phone for RSVP questions" error="Use a Sri Lankan number like 077 123 4567.">
            <Input defaultValue="0771" aria-invalid />
          </Field>
          <Field label="Invitation code" description="Read-only">
            <Input defaultValue="party42" readOnly />
          </Field>
          <Field label="Seat label" optional description="Disabled until the guest is saved">
            <Input disabled placeholder="Hall B, table 4" />
          </Field>
        </Specimen>
        <Specimen label="Groups, search, text area">
          <Field label="Google Maps link" optional>
            <InputGroup leading={<MapPin className="size-5" strokeWidth={1.75} aria-hidden />}>
              <Input placeholder="https://maps.app.goo.gl/…" />
            </InputGroup>
          </Field>
          <SearchField label="Find a guest" value={query} onValueChange={setQuery} count={1} />
          <Field label="Note for this family" optional description="Shown on their invitation only">
            <Textarea defaultValue="Please arrive by 9.00 AM for the poruwa ceremony." />
          </Field>
        </Specimen>
        <Specimen label="Date, time, choice">
          <DatePicker label="Wedding date" value={date} onChange={setDate} />
          <TimeField label="Starts" value={time} onChange={setTime} />
          <Field label="Meal">
            <Select
              value={meal}
              onValueChange={setMeal}
              options={[
                { value: "veg", label: "Vegetarian" },
                { value: "non-veg", label: "Non-vegetarian" },
              ]}
              aria-label="Meal"
            />
          </Field>
        </Specimen>
        <Specimen label="Segmented, stepper, radio">
          <SegmentedControl
            aria-label="Invited as"
            value={invitedAs}
            onValueChange={setInvitedAs}
            options={[
              { value: "single", label: "One person" },
              { value: "couple", label: "Couple" },
              { value: "group", label: "Family" },
            ]}
          />
          <NumberField label="Seats" value={seats} onValueChange={setSeats} />
          <RadioGroup
            aria-label="Age group"
            value={age}
            onValueChange={setAge}
            options={[
              { value: "adult", label: "Adult", description: "18 to 39" },
              { value: "elder", label: "Elder", description: "Larger text on their card" },
            ]}
          />
        </Specimen>
        <Specimen label="Switch, checkbox, filter chips" note="Chips wrap; they never clip">
          <Switch checked={reminders} onCheckedChange={setReminders} label="Remind undecided guests" description="One WhatsApp-ready message, a week before" />
          <Checkbox checked={notes} onCheckedChange={setNotes} label="Show seat labels on cards" />
          <FilterChips
            aria-label="Show guests"
            value={chip}
            onValueChange={setChip}
            options={[
              { value: "all", label: "All", count: 6 },
              { value: "coming", label: "Coming", count: 1 },
              { value: "undecided", label: "Undecided", count: 1 },
              { value: "not-coming", label: "Not coming", count: 1 },
              { value: "not-answered", label: "No answer", count: 2 },
              { value: "not-sent", label: "Not sent", count: 1 },
            ]}
          />
        </Specimen>
        <Specimen label="Email code (feature flag, off)" note="Shown only when the email sender is wired">
          <OtpField label="Enter the 6-digit code we emailed you" value={otp} onValueChange={setOtp} description="Sent to tenu@example.com" />
          <OtpField label="Code" value="123" error="That code has expired. Send a new one." />
        </Specimen>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ lists, tables, meter */

function ListsSection() {
  return (
    <Section
      id="lists"
      title="Lists, tables, meter"
      intro="Phones get feed rows with one primary action and an overflow menu. Tablets and desktops get the table. The meter counts one unit (guests) in at most three colours."
    >
      <div className="grid gap-8 lg:grid-cols-2">
        <Specimen label="Guest row (ListRow)" note="Default, selected, long name; one action + overflow">
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface px-1">
            {SAMPLE_GUESTS.slice(0, 3).map((g, i) => (
              <li key={g.id}>
                <ListRow
                  selected={i === 1}
                  leading={<img src={g.avatar} alt="" className="size-12 rounded-full bg-primary-soft" />}
                  title={i === 2 ? "Wickramasinghe Family (Kandy, mother's side)" : g.name}
                  meta={`${g.seats} ${g.seats === 1 ? "seat" : "seats"} · ${g.opened}`}
                  status={<StatusBadge status={g.status} size="sm" />}
                  primaryAction={
                    <Button variant="secondary" size="icon" aria-label={`Send ${g.name} their link`}>
                      <Send className="size-5" strokeWidth={1.75} aria-hidden />
                    </Button>
                  }
                  menuItems={
                    <>
                      <MenuItem>Copy link</MenuItem>
                      <MenuItem>Edit</MenuItem>
                      <MenuSeparator />
                      <MenuItem danger>Turn off link</MenuItem>
                    </>
                  }
                />
              </li>
            ))}
            <li lang="si">
              <ListRow
                leading={<img src="/age/elder.svg" alt="" className="size-12 rounded-full bg-primary-soft" />}
                title="නිර්මලා නැන්දා"
                meta="ආසන 1 · ඊයේ විවෘත කළා"
                status={<StatusBadge status="undecided" size="sm" />}
              />
            </li>
          </ul>
        </Specimen>
        <div className="grid content-start gap-8">
          <Specimen label="Meter">
            <Card>
              <Meter
                segments={[
                  { label: "coming", value: 38, tone: "success" },
                  { label: "undecided", value: 9, tone: "warning" },
                  { label: "not coming", value: 6, tone: "neutral" },
                ]}
                total={80}
                unit={{ one: "guest", other: "guests" }}
                label="coming"
              />
            </Card>
          </Specimen>
          <Specimen label="Steps (non-gated)" note="Vertical on desktop; compact on phones">
            <div className="grid gap-4 sm:grid-cols-2">
              <Steps
                onStepSelect={() => {}}
                steps={[
                  { id: "names", label: "Names", state: "done" },
                  { id: "date", label: "Date and time", state: "done" },
                  { id: "venue", label: "Venue", state: "current" },
                  { id: "wording", label: "Wording", state: "todo" },
                  { id: "contact", label: "RSVP contact", state: "error", description: "Add a phone number" },
                ]}
              />
              <Steps
                orientation="compact"
                steps={[
                  { id: "names", label: "Names", state: "done" },
                  { id: "venue", label: "Venue", state: "current" },
                  { id: "wording", label: "Wording", state: "todo" },
                ]}
              />
            </div>
          </Specimen>
        </div>
      </div>
      <Specimen label="Table: rows, empty, loading">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead sortable sort="ascending">
                Guest
              </TableHead>
              <TableHead>Answer</TableHead>
              <TableHead numeric>Seats</TableHead>
              <TableHead>Last activity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SAMPLE_GUESTS.slice(0, 3).map((g, i) => (
              <TableRow key={g.id} selected={i === 0}>
                <TableCell className="font-medium">{g.name}</TableCell>
                <TableCell>
                  <StatusBadge status={g.status} size="sm" />
                </TableCell>
                <TableCell numeric>{g.seats}</TableCell>
                <TableCell className="text-text-muted">{g.opened}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="grid gap-4 md:grid-cols-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guest</TableHead>
                <TableHead>Answer</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableEmpty colSpan={2}>No guests match "Perera". Try part of the family name.</TableEmpty>
            </TableBody>
          </Table>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guest</TableHead>
                <TableHead>Answer</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableSkeleton rows={3} columns={2} />
            </TableBody>
          </Table>
        </div>
      </Specimen>
      <div className="grid gap-8 md:grid-cols-2">
        <EmptyState
          moonstone
          title="No guests yet"
          description="Add the first family and we'll make their private link, ready for WhatsApp."
          action={<Button icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />}>Add guest</Button>}
        />
        <Card className="grid content-start gap-4">
          <CardHeader>
            <CardTitle>Loading</CardTitle>
            <CardDescription>Skeletons hold the real layout, so nothing jumps.</CardDescription>
          </CardHeader>
          <div className="flex items-center gap-3">
            <Skeleton className="size-12 rounded-full" />
            <div className="grid flex-1 gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <MoonstoneRule />
        </Card>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ overlays */

function OverlaysSection() {
  const [sheet, setSheet] = useState(false);
  const [preview, setPreview] = useState(false);
  const [palette, setPalette] = useState(false);
  return (
    <Section id="overlays" title="Overlays and feedback" intro="Phones use sheets; desktops use dialogs, menus and popovers. Toasts confirm every change, with Undo where it can be undone.">
      <div className="flex flex-wrap gap-2">
        <Dialog>
          <DialogTrigger render={<Button variant="secondary" />}>Dialog</DialogTrigger>
          <DialogContent
            title="Add a guest"
            description="We'll make their private link when you save."
            footer={
              <>
                <Button variant="ghost">Cancel</Button>
                <Button>Save guest</Button>
              </>
            }
          >
            <Field label="Family or guest name">
              <Input placeholder="e.g. Silva Family" />
            </Field>
          </DialogContent>
        </Dialog>
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="danger" />}>Confirm destructive</AlertDialogTrigger>
          <AlertDialogContent
            title="Turn off the Silva family's link?"
            description="They won't be able to open the invitation. You can make a new link later."
            confirmLabel="Turn off link"
            onConfirm={() => {}}
          />
        </AlertDialog>
        <Button variant="secondary" onClick={() => setSheet(true)}>
          Sheet
        </Button>
        <Button variant="secondary" icon={<Eye className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setPreview(true)}>
          Full-height preview
        </Button>
        <Menu>
          <MenuTrigger render={<Button variant="secondary" />}>Menu</MenuTrigger>
          <MenuContent>
            <MenuItem>
              <Copy className="size-5" strokeWidth={1.75} aria-hidden /> Copy link
            </MenuItem>
            <MenuItem>
              <Link2 className="size-5" strokeWidth={1.75} aria-hidden /> Show link
            </MenuItem>
            <MenuSeparator />
            <MenuItem danger>Turn off link</MenuItem>
          </MenuContent>
        </Menu>
        <Popover>
          <PopoverTrigger render={<Button variant="secondary" />}>Popover</PopoverTrigger>
          <PopoverContent title="What “undecided” means">
            <p className="text-label text-text-muted">They opened the invitation and answered “Not sure yet”, or opened it without answering.</p>
          </PopoverContent>
        </Popover>
        <Tooltip content="Copies this family's private link">
          <Button variant="secondary" size="icon" aria-label="Copy link">
            <Copy className="size-5" strokeWidth={1.75} aria-hidden />
          </Button>
        </Tooltip>
        <Button variant="secondary" onClick={() => toast.success("Link copied", { description: "Paste it into WhatsApp for the Silva family." })}>
          Toast
        </Button>
        <Button variant="secondary" onClick={() => toast.success("Ravindu removed", { action: { label: "Undo", onClick: () => {} } })}>
          Toast with undo
        </Button>
        <Button variant="secondary" onClick={() => toast.error("Couldn't save", { description: "Check your connection; your changes are kept here." })}>
          Error toast
        </Button>
        <Button variant="secondary" onClick={() => setPalette(true)}>
          Command palette <Kbd>Ctrl K</Kbd>
        </Button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Specimen label="Tabs: underline (page)">
          <Tabs defaultValue="guests">
            <TabsList>
              <Tab value="guests">Guests</Tab>
              <Tab value="card">Card</Tab>
              <Tab value="share">Share</Tab>
            </TabsList>
            <TabsPanel value="guests" className="pt-3 text-label text-text-muted">
              6 families, 14 seats.
            </TabsPanel>
          </Tabs>
        </Specimen>
        <Specimen label="Tabs: segmented (in sheets)">
          <Tabs defaultValue="details">
            <TabsList variant="segmented">
              <Tab value="details">Details</Tab>
              <Tab value="schedule">Schedule</Tab>
              <Tab value="contact">Contact</Tab>
            </TabsList>
          </Tabs>
          <Collapsible label="More options">
            <p className="text-label text-text-muted">Rarely needed settings stay folded away until asked for.</p>
          </Collapsible>
        </Specimen>
      </div>
      <Sheet open={sheet} onOpenChange={setSheet} title="Send the Silva family their link" description="Opens WhatsApp with the message ready." footer={<Button size="lg">Open WhatsApp</Button>}>
        <p className="text-body text-text-muted">“You're invited to Binuri & Sameera's wedding. Your private invitation: invite.me/i/…”</p>
      </Sheet>
      <Sheet open={preview} onOpenChange={setPreview} title="Preview" hideTitle snapPoints={[0.92]} bodyClassName="grid place-items-center pb-8">
        <InvitationThumb card={sampleCard("traditional-golden-caller")} size="lg" />
        <p className="mt-4 flex items-center gap-2 text-label text-text-muted">
          <Info className="size-4" strokeWidth={1.75} aria-hidden /> In the editor this sheet holds the live card at full height.
        </p>
      </Sheet>
      <CommandPalette
        open={palette}
        onOpenChange={setPalette}
        groups={[
          { label: "Guests", items: SAMPLE_GUESTS.slice(0, 4).map((g) => ({ id: g.id, label: g.name, icon: Users, onSelect: () => {} })) },
          { label: "Actions", items: [{ id: "add", label: "Add a guest", icon: UserPlus, onSelect: () => {} }] },
        ]}
      />
    </Section>
  );
}

/* ------------------------------------------------------------------ invitation thumbnails */

const LOOKS: { preset: PresetId; look: Record<string, string>; name: string }[] = [
  { preset: "traditional-golden-caller", look: { backdrop: "ivory" }, name: "Golden Caller · ivory" },
  { preset: "traditional-golden-caller", look: { backdrop: "midnight" }, name: "Golden Caller · midnight" },
  { preset: "beira-dusk", look: { hour: "dusk" }, name: "Beira Dusk · dusk" },
  { preset: "beira-dusk", look: { hour: "golden" }, name: "Beira Dusk · golden" },
  { preset: "ceylon-block-print", look: { palette: "crimson" }, name: "Ceylon Block Print · crimson" },
  { preset: "sanni-tiles", look: { palette: "teal" }, name: "Sanni Tiles · teal" },
];

function InvitationSection() {
  const long = { ...sampleCard("ceylon-block-print", { palette: "coral" }), name1: "Thilini Wickramasinghe", name2: "Dinuka Jayawardena" };
  return (
    <Section
      id="invitation"
      title="Invitation thumbnails"
      intro="Static posters, not live pages: no iframe, no network, no layout shift. Names stay legible at every size; the old-gold frame marks the invitation as the ceremonial object."
    >
      <div className="flex flex-wrap items-end gap-4">
        {LOOKS.map((l) => (
          <figure key={l.name} className="grid gap-2">
            <InvitationThumb card={sampleCard(l.preset, l.look)} size="md" />
            <figcaption className="text-caption text-text-muted">{l.name}</figcaption>
          </figure>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <InvitationThumb card={sampleCard("traditional-golden-caller")} size="sm" />
        <InvitationThumb card={sampleCard("traditional-golden-caller")} size="md" />
        <InvitationThumb card={sampleCard("traditional-golden-caller")} size="lg" />
      </div>
      <Specimen label="Long names" note="Wrap between words; shrink to the 14px floor (12px at sm) before anything clips">
        <div className="flex flex-wrap items-end gap-4">
          {(["traditional-golden-caller", "beira-dusk", "ceylon-block-print", "sanni-tiles"] as const).map((preset) =>
            (["sm", "md", "lg"] as const).map((size) => (
              <InvitationThumb key={preset + size} card={{ ...long, preset, look: {} }} size={size} />
            )),
          )}
        </div>
      </Specimen>
    </Section>
  );
}

/* ------------------------------------------------------------------ frames */

function DeviceFrame({ title, src, width, height }: { title: string; src: string; width: number; height: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(Math.min(1, (entry?.contentRect.width ?? width) / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <figure className="grid min-w-0 gap-2">
      <figcaption className="text-label font-semibold">
        {title} <span className="font-normal text-text-muted">· {width}×{height}</span>
      </figcaption>
      <div ref={box} className="w-full min-w-0 overflow-hidden" style={{ maxWidth: width }}>
        <div className="overflow-hidden rounded-xl border border-border-strong" style={{ height: height * scale }}>
          <iframe
            title={title}
            src={src}
            loading="lazy"
            width={width}
            height={height}
            className="origin-top-left border-0 bg-background"
            style={{ transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </figure>
  );
}

function FramesSection() {
  return (
    <Section
      id="frames"
      title="Device frames"
      intro="The same primitives composed for each device, with sample content. These are system demos; the real screens are designed in Phase 2 and built in Phase 3."
    >
      <div className="grid items-start gap-8 xl:grid-cols-[390px_minmax(0,1fr)]">
        <DeviceFrame title="Mobile" src="/design-system-frame/mobile" width={390} height={844} />
        <DeviceFrame title="Tablet" src="/design-system-frame/tablet" width={834} height={1112} />
      </div>
      <DeviceFrame title="Desktop" src="/design-system-frame/desktop" width={1440} height={900} />
      <DeviceFrame title="Desktop, dark" src="/design-system-frame/desktop?theme=dark" width={1440} height={900} />
    </Section>
  );
}
