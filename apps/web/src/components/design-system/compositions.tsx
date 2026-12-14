import { sampleCard } from "@/presets/sample";
import {
  ActionBar,
  Avatar,
  Badge,
  BottomTabBar,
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
  Sidebar,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  TabBarAction,
  TabBarItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TopBar,
  useCommandShortcut,
} from "@invite-me/ui/components";
import { CheckCircle2, Clock, Copy, HelpCircle, Home, LayoutDashboard, Link2, Mail, Palette, Plus, Printer, Send, Settings, UserPlus, Users, XCircle } from "lucide-react";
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

/** Phone composition: feed-like guest list, thumb-reach Add guest, tab bar with a centred Create. */
export function MobileComposition() {
  const { query, setQuery, filter, setFilter, rows } = useGuests();
  return (
    <div className="min-h-dvh bg-background pb-[calc(var(--tabbar-h)+5.5rem)]">
      <TopBar start={<Brand />} end={<Avatar name="Tenu Perera" size={36} />} />
      <main className="grid gap-5 px-(--gutter) pt-4">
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
      <ActionBar>
        <Button size="lg" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />}>
          Add guest
        </Button>
      </ActionBar>
      <BottomTabBar>
        <TabBarItem icon={Home} label="Home" />
        <TabBarItem icon={Mail} label="Invitations" active />
        <TabBarAction icon={Plus} label="Create" />
        <TabBarItem icon={Users} label="Replies" badge={3} />
        <TabBarItem icon={Settings} label="Account" />
      </BottomTabBar>
    </div>
  );
}

/** Tablet and desktop composition: sidebar (rail on tablet), context bar, dense guest table. */
export function DashboardComposition({ rail = false }: { rail?: boolean }) {
  const { query, setQuery, filter, setFilter, rows } = useGuests();
  const [palette, setPalette] = useState(false);
  useCommandShortcut(() => setPalette(true));
  return (
    <div className="flex min-h-dvh bg-background">
      <Sidebar collapsed={rail} density={rail ? "default" : "compact"}>
        <SidebarHeader>
          <Brand withName={!rail} />
        </SidebarHeader>
        <SidebarGroup label="Binuri & Sameera">
          <SidebarItem icon={LayoutDashboard} label="Overview" />
          <SidebarItem icon={Users} label="Guests" badge={6} active />
          <SidebarItem icon={Palette} label="Card design" />
          <SidebarItem icon={Printer} label="Print or PDF" />
        </SidebarGroup>
        <SidebarGroup label="Your account">
          <SidebarItem icon={Mail} label="All invitations" />
          <SidebarItem icon={UserPlus} label="Co-hosts" description="Coming soon" disabled />
        </SidebarGroup>
        <SidebarFooter>
          <SidebarItem icon={Settings} label="Settings" />
        </SidebarFooter>
      </Sidebar>
      <div className="min-w-0 flex-1">
        <TopBar end={<><SearchTrigger onClick={() => setPalette(true)} /><Avatar name="Tenu Perera" size={36} /></>}>
          <Breadcrumbs items={[{ label: "Invitations" }, { label: "Binuri & Sameera" }, { label: "Guests" }]} />
        </TopBar>
        <main className="mx-auto grid max-w-(--content-max) gap-6 px-(--gutter) py-6">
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
