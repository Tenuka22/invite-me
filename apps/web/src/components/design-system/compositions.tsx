import { sampleCard } from "@/presets/sample";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CommandPalette,
  FilterChips,
  ListRow,
  MenuItem,
  MenuSeparator,
  Meter,
  PageHeader,
  SearchField,
  SearchTrigger,
  BottomNav,
  BottomNavAction,
  BottomNavItem,
  NavAction,
  NavBar,
  NavLink,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useCommandShortcut,
} from "@invite-me/ui/components";
import { CheckCircle2, Clock, Copy, HelpCircle, Home, Link2, Mail, Plus, Printer, Send, User, UserPlus, XCircle } from "lucide-react";
import { useMemo, useState } from "react";

import { Brand } from "@/components/brand";
import { InvitationThumb } from "@/components/invitation-thumb";

import { SAMPLE_GUESTS, STATUS_TONE, STATUS_WORD, type SampleGuest } from "./sample";

const STATUS_ICON = { coming: CheckCircle2, undecided: HelpCircle, "not-coming": XCircle, "not-answered": Clock, "not-sent": Send } as const;

export function StatusBadge({ status, size }: { status: SampleGuest["status"]; size?: "sm" | "md" }) {
  return (
    <Badge tone={STATUS_TONE[status]} icon={STATUS_ICON[status]} size={size}>
      {STATUS_WORD[status]}
    </Badge>
  );
}

const CHIPS = [
  { value: "all", label: "All", count: 6 },
  { value: "coming", label: "Coming", count: 1 },
  { value: "undecided", label: "Undecided", count: 1 },
  { value: "not-coming", label: "Not coming", count: 1 },
  { value: "not-answered", label: "No answer", count: 2 },
  { value: "not-sent", label: "Not sent", count: 1 },
];

const METER = {
  segments: [
    { label: "coming", value: 4, tone: "success" },
    { label: "undecided", value: 1, tone: "warning" },
    { label: "not coming", value: 2, tone: "neutral" },
  ],
  total: 14,
  unit: { one: "guest", other: "guests" },
  label: "coming",
} as const;

function useGuests() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const rows = useMemo(
    () => SAMPLE_GUESTS.filter((g) => (filter === "all" || g.status === filter) && g.name.toLowerCase().includes(query.toLowerCase())),
    [query, filter],
  );
  return { query, setQuery, filter, setFilter, rows };
}

function GuestMenu({ name }: { name: string }) {
  return (
    <>
      <MenuItem>
        <Copy className="size-5" strokeWidth={1.75} aria-hidden /> Copy link
      </MenuItem>
      <MenuItem>
        <Link2 className="size-5" strokeWidth={1.75} aria-hidden /> Edit {name}
      </MenuItem>
      <MenuSeparator />
      <MenuItem danger>Turn off link</MenuItem>
    </>
  );
}

/** The one centred nav pill, as the app shell draws it. */
function CompositionNav() {
  return (
    <NavBar className="absolute">
      <span className="grid size-10 place-items-center"><Brand withName={false} /></span>
      <NavLink label="Home" icon={Home} href="#" />
      <NavLink label="Invitations" icon={Mail} active href="#" />
      <NavLink label="Profile" icon={User} href="#" />
      <NavAction label="New" icon={Plus} />
    </NavBar>
  );
}

/** Phone composition: feed-like guest list, thumb-reach Add guest, the centred nav pill on top. */
export function MobileComposition() {
  const { query, setQuery, filter, setFilter, rows } = useGuests();
  return (
    <div className="min-h-dvh bg-background pb-40">
      <BottomNav>
        <BottomNavItem label="Home" icon={Home} href="#" />
        <BottomNavItem label="Invites" icon={Mail} active href="#" />
        <BottomNavAction label="New invitation" icon={Plus} />
        <BottomNavItem label="Profile" icon={User} href="#" />
      </BottomNav>
      <main className="grid gap-5 px-(--gutter) pt-6">
        <div className="flex items-center gap-4">
          <InvitationThumb card={sampleCard("traditional-golden-caller")} size="sm" />
          <div className="min-w-0">
            <h1 className="font-ceremony text-display font-medium">Binuri &amp; Sameera</h1>
            <p className="text-label text-text-muted">Saturday, 23 January 2027 · The Kingsbury</p>
          </div>
        </div>
        <Meter {...METER} />
        <SearchField label="Find a guest" value={query} onValueChange={setQuery} placeholder="Name or family" count={rows.length} />
        <FilterChips aria-label="Show guests" value={filter} onValueChange={setFilter} options={CHIPS} />
        <ul className="-mx-3 divide-y divide-border">
          {rows.map((g) => (
            <li key={g.id}>
              <ListRow
                leading={<img src={g.avatar} alt="" className="size-12 rounded-full bg-primary-soft" />}
                title={g.name}
                meta={`${g.seats} ${g.seats === 1 ? "seat" : "seats"} · ${g.opened}`}
                status={<StatusBadge status={g.status} size="sm" />}
                primaryAction={
                  <Button variant="secondary" size="icon" aria-label={`Send ${g.name} their link`}>
                    <Send className="size-5" strokeWidth={1.75} aria-hidden />
                  </Button>
                }
                menuItems={<GuestMenu name={g.name} />}
              />
            </li>
          ))}
        </ul>
      </main>
      <div className="fixed inset-x-0 bottom-24 z-(--z-nav) flex justify-center px-4 md:hidden">
        <Button size="lg" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />}>
          Add guest
        </Button>
      </div>
    </div>
  );
}

/** Tablet and desktop composition: the centred nav pill, breadcrumbs, dense guest table. */
export function DashboardComposition() {
  const { query, setQuery, filter, setFilter, rows } = useGuests();
  const [palette, setPalette] = useState(false);
  useCommandShortcut(() => setPalette(true));
  return (
    <div className="min-h-dvh bg-background">
      <CompositionNav />
      <div className="min-w-0">
        <main className="mx-auto grid max-w-(--content-max) gap-6 px-(--gutter) pb-10 pt-[calc(var(--header-h)+0.5rem)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Breadcrumbs items={[{ label: "Invitations" }, { label: "Binuri & Sameera" }, { label: "Guests" }]} />
            <SearchTrigger onClick={() => setPalette(true)} />
          </div>
          <PageHeader
            title="Guests"
            description="Every family gets its own private link. Replies update here on their own."
            actions={
              <>
                <Button variant="secondary" icon={<Send className="size-5" strokeWidth={1.75} aria-hidden />}>
                  Send all unsent
                </Button>
                <Button icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />}>Add guest</Button>
              </>
            }
          />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
            <Card>
              <Meter {...METER} />
            </Card>
            <Card className="flex items-center gap-4">
              <InvitationThumb card={sampleCard("traditional-golden-caller")} size="sm" />
              <div className="grid gap-1">
                <p className="font-ceremony text-title font-medium">Binuri &amp; Sameera</p>
                <p className="text-label text-text-muted">23 Jan 2027</p>
              </div>
            </Card>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SearchField label="Find a guest" hideLabel value={query} onValueChange={setQuery} placeholder="Find a guest" className="w-full max-w-xs" />
            <FilterChips aria-label="Show guests" value={filter} onValueChange={setFilter} options={CHIPS} density="compact" />
          </div>
          <Table density="compact">
            <TableHeader>
              <TableRow>
                <TableHead sortable sort="ascending">Guest</TableHead>
                <TableHead>Answer</TableHead>
                <TableHead numeric>Seats</TableHead>
                <TableHead numeric>Coming</TableHead>
                <TableHead>Last activity</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((g, i) => (
                <TableRow key={g.id} selected={i === 1}>
                  <TableCell>
                    <span className="flex items-center gap-3">
                      <img src={g.avatar} alt="" className="size-8 rounded-full bg-primary-soft" />
                      <span className="font-medium">{g.name}</span>
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={g.status} size="sm" />
                  </TableCell>
                  <TableCell numeric>{g.seats}</TableCell>
                  <TableCell numeric>{g.coming ?? "—"}</TableCell>
                  <TableCell className="text-text-muted">{g.opened}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="secondary" size="compact" icon={<Copy className="size-4" strokeWidth={1.75} aria-hidden />}>
                      Copy link
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </main>
      </div>
      <CommandPalette
        open={palette}
        onOpenChange={setPalette}
        groups={[
          { label: "Guests", items: SAMPLE_GUESTS.slice(0, 4).map((g) => ({ id: g.id, label: g.name, hint: STATUS_WORD[g.status], onSelect: () => {} })) },
          {
            label: "Actions",
            items: [
              { id: "add", label: "Add a guest", icon: UserPlus, onSelect: () => {} },
              { id: "new", label: "Create an invitation", icon: Plus, onSelect: () => {} },
              { id: "print", label: "Print or save as PDF", icon: Printer, onSelect: () => {} },
            ],
          },
        ]}
      />
    </div>
  );
}
