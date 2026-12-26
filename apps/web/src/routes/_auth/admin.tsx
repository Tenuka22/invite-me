import type { AppRouterClient } from "@invite-me/api/routers/index";
import type { AccountType } from "@invite-me/api/invites/account";
import type { PresetId } from "@invite-me/api/invites/card";
import { Button, Dialog, DialogContent, EmptyState, FilterChips, PageHeader, Pager, SearchField, SegmentedControl, Select, Skeleton, Tooltip, buttonStyles, usePages } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Copy, Download, LogOut, Mail } from "lucide-react";
import { useMemo, useState } from "react";

import { titleCase } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { daysLabel, daysUntil } from "@/components/invitation-tile";
import { NotFound } from "@/components/not-found";
import { PersonAvatar } from "@/components/person-avatar";
import { useAccount } from "@/lib/account";
import { downloadCsv } from "@/lib/csv";
import { PRESETS } from "@/presets";
import { sampleCard } from "@/presets/sample";
import { orpc } from "@/utils/orpc";

/** The site's admin page. The server answers only the address in `ADMIN_EMAIL`; this just draws what it sends. */
export const Route = createFileRoute("/_auth/admin")({
  head: () => ({ meta: [{ title: "Admin · Invite Me" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminPage,
});

type Overview = Awaited<ReturnType<AppRouterClient["account"]["overview"]>>;
type Person = Overview["users"][number];
type Wedding = Overview["weddings"][number];

const TYPES: Record<AccountType, string> = { planner: "Planner", personal: "Own celebration" };
const TYPE_OPTIONS = (Object.keys(TYPES) as AccountType[]).map((value) => ({ value, label: TYPES[value] }));
const WEEK = 7 * 86_400_000;
const WEEKS = 12;
const PAGE = 20;

const day = (value: string | number) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const couple = (w: Wedding) => w.names.filter(Boolean).map(titleCase).join(" & ");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function AdminPage() {
  const account = useAccount();
  const overview = useQuery({ ...orpc.account.overview.queryOptions(), enabled: account.data?.admin === true });
  if (account.data && !account.data.admin) return <NotFound inline title="Page not found" description="There is nothing here." />;
  if (overview.isError) {
    return <EmptyState title="We couldn't load the admin figures" description="Check your connection and try again." action={<Button variant="secondary" onClick={() => void overview.refetch()}>Try again</Button>} />;
  }
  if (!overview.data) {
    return (
      <div role="status" aria-label="Loading admin" className="grid gap-6">
        <Skeleton className="h-16 w-72 max-w-full" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }
  return <Admin data={overview.data} />;
}

type View = "people" | "weddings";

function Admin({ data }: { data: Overview }) {
  const [view, setView] = useState<View>("people");
  const [personId, setPersonId] = useState<string | null>(null);
  const [weddingId, setWeddingId] = useState<string | null>(null);
  const soon = data.weddings.filter((w) => daysUntil(w.date) >= 0 && daysUntil(w.date) <= 30).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:gap-8">
      <PageHeader title="Admin" description="Everyone using Invite Me and every invitation on it. Guests' names and links are never shown here." className="mb-0" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Growth data={data} />
        <Designs weddings={data.weddings} />
      </div>

      {soon.length > 0 ? (
        <section aria-labelledby="admin-soon" className="grid gap-3">
          <h2 id="admin-soon" className="font-ceremony text-heading">
            In the next 30 days
          </h2>
          <ul className="-mx-(--gutter) flex snap-x gap-3 overflow-x-auto px-(--gutter) pb-2 [scrollbar-width:none]">
            {soon.map((w) => (
              <li key={w.id} className="snap-start">
                <button type="button" onClick={() => setWeddingId(w.id)} className="flex h-full w-64 items-center gap-4 rounded-xl bg-surface p-3 text-left shadow-rest transition-[box-shadow,translate] duration-(--duration-base) hover:-translate-y-0.5 hover:shadow-raised">
                  <InvitationThumb card={sampleCard(w.preset)} size="sm" className="w-12 shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{couple(w)}</span>
                    <span className="block text-label text-text-muted">{daysLabel(w.date)}</span>
                    <span className="block text-label text-text-muted">{plural(w.coming, "seat")} coming</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Everyone and every invitation" className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-xl bg-surface p-4 shadow-rest md:p-6">
        <SegmentedControl
          aria-label="List"
          className="sm:max-w-sm"
          value={view}
          onValueChange={(v) => setView(v as View)}
          options={[
            { value: "people", label: `People ${data.users.length}` },
            { value: "weddings", label: `Invitations ${data.weddings.length}` },
          ]}
        />
        {view === "people" ? <People data={data} onOpen={setPersonId} /> : <Weddings weddings={data.weddings} onOpen={setWeddingId} />}
      </section>

      <PersonPanel data={data} person={data.users.find((u) => u.id === personId) ?? null} onClose={() => setPersonId(null)} onWedding={(id) => { setPersonId(null); setWeddingId(id); }} />
      <WeddingPanel data={data} wedding={data.weddings.find((w) => w.id === weddingId) ?? null} onClose={() => setWeddingId(null)} onPerson={(id) => { setWeddingId(null); setPersonId(id); }} />
    </div>
  );
}

const SERIES = {
  people: { label: "People", of: (data: Overview) => data.users },
  weddings: { label: "Invitations", of: (data: Overview) => data.weddings },
} as const;

/** New people or weddings, week by week, with the total beside it. */
function Growth({ data }: { data: Overview }) {
  const [series, setSeries] = useState<keyof typeof SERIES>("people");
  const now = Date.now();
  const rows = SERIES[series].of(data);
  const weeks = useMemo(() => {
    const counts = Array.from({ length: WEEKS }, () => 0);
    for (const row of rows) {
      const ago = Math.floor((now - row.createdAt) / WEEK);
      if (ago >= 0 && ago < WEEKS) counts[WEEKS - 1 - ago]! += 1;
    }
    return counts;
    // `now` moves on every render; the weeks only need today's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);
  const most = Math.max(1, ...weeks);
  return (
    <section aria-labelledby="admin-growth" className="grid content-between gap-6 rounded-xl bg-betel p-5 text-[#f4f8e9] shadow-rest md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="admin-growth" className="font-ceremony text-[3.25rem] leading-none tabular-nums">
            {rows.length}
          </h2>
          <p className="mt-1 text-label opacity-85">
            {SERIES[series].label.toLowerCase()} in all, {weeks[WEEKS - 1]} new this week
          </p>
        </div>
        <div role="group" aria-label="Show" className="flex gap-1">
          {(Object.keys(SERIES) as (keyof typeof SERIES)[]).map((key) => (
            <button key={key} type="button" aria-pressed={series === key} onClick={() => setSeries(key)} className="min-h-11 rounded-md px-3 text-label font-semibold opacity-75 hover:opacity-100 aria-pressed:bg-white/15 aria-pressed:opacity-100">
              {SERIES[key].label}
            </button>
          ))}
        </div>
      </div>
      <ol className="flex h-36 items-end gap-1.5 md:gap-2">
        {weeks.map((n, i) => {
          const from = day(now - (WEEKS - i) * WEEK + 86_400_000);
          return (
            <li key={i} className="group h-full flex-1">
              <Tooltip content={`${n} new, week from ${from}`}>
                <button type="button" aria-label={`${n} new, week from ${from}`} className="flex h-full w-full items-end rounded-sm">
                  <span className="w-full rounded-sm bg-[#cfe08a] transition-[height,background-color] duration-(--duration-slow) ease-(--ease-out) group-hover:bg-[#fcfdf9]" style={{ height: n === 0 ? "3px" : `${(n / most) * 100}%`, opacity: n === 0 ? 0.4 : 1 }} />
                </button>
              </Tooltip>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Which designs people pick, most first. */
function Designs({ weddings }: { weddings: readonly Wedding[] }) {
  const picked = Object.entries(weddings.reduce<Partial<Record<PresetId, number>>>((all, w) => ({ ...all, [w.preset]: (all[w.preset] ?? 0) + 1 }), {})) as [PresetId, number][];
  const top = picked.sort((a, b) => b[1] - a[1]).slice(0, 4);
  const families = weddings.reduce((sum, w) => sum + w.families, 0);
  const replied = weddings.reduce((sum, w) => sum + w.replied, 0);
  return (
    <section aria-labelledby="admin-designs" className="grid content-between gap-5 rounded-xl bg-young p-5 text-[#12392a] shadow-rest md:p-7">
      <div>
        <h2 id="admin-designs" className="font-ceremony text-heading leading-tight">
          Most chosen designs
        </h2>
        <p className="mt-1 text-label">
          {plural(families, "family", "families")} invited, {plural(replied, "reply", "replies")}
        </p>
      </div>
      {top.length === 0 ? (
        <p>No invitations yet.</p>
      ) : (
        <ol className="flex items-end gap-3">
          {top.map(([id, n], i) => (
            <li key={id} className="min-w-0 flex-1 text-label" style={{ maxWidth: `${8 - i * 0.9}rem` }}>
              <InvitationThumb card={sampleCard(id)} size="sm" className="w-full" />
              <span className="mt-2 block truncate font-semibold">{PRESETS[id].name}</span>
              {plural(n, "invitation")}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

type PeopleSort = "new" | "weddings" | "name";

function People({ data, onOpen }: { data: Overview; onOpen: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState<PeopleSort>("new");
  const weddings = useMemo(() => {
    const n = new Map<string, number>();
    for (const w of data.weddings) for (const id of [w.ownerId, ...w.partnerIds]) n.set(id, (n.get(id) ?? 0) + 1);
    return n;
  }, [data.weddings]);
  const needle = query.trim().toLowerCase();
  const kind = (u: Person) => u.type ?? "none";
  const rows = data.users
    .filter((u) => (type === "all" || kind(u) === type) && (!needle || `${u.name} ${u.email}`.toLowerCase().includes(needle)))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "weddings" ? (weddings.get(b.id) ?? 0) - (weddings.get(a.id) ?? 0) : b.createdAt - a.createdAt));
  const pages = usePages(rows, PAGE, `${type} ${sort} ${needle}`);
  const count = (value: string) => data.users.filter((u) => kind(u) === value).length;
  return (
    <>
      <Tools
        query={query}
        onQuery={setQuery}
        placeholder="Name or email"
        sort={sort}
        onSort={(v) => setSort(v as PeopleSort)}
        sorts={[{ value: "new", label: "Newest first" }, { value: "weddings", label: "Most invitations" }, { value: "name", label: "By name" }]}
        onExport={() =>
          downloadCsv("people.csv", [["Name", "Email", "Uses it as", "Invitations", "Joined"], ...rows.map((u) => [u.name, u.email, u.type ? TYPES[u.type] : "Not chosen", weddings.get(u.id) ?? 0, day(u.createdAt)])])
        }
      />
      <FilterChips
        aria-label="Show people"
        value={type}
        onValueChange={setType}
        options={[{ value: "all", label: "All", count: data.users.length }, ...TYPE_OPTIONS.map((o) => ({ ...o, label: `${o.label}s`, count: count(o.value) })), { value: "none", label: "Not chosen", count: count("none") }].filter((o) => o.count > 0)}
      />
      <Rows empty="No one matches" pages={pages} noun="people">
        {pages.rows.map((u) => (
          <RowButton key={u.id} onClick={() => onOpen(u.id)} leading={<PersonAvatar name={u.email} size={44} />} title={u.name || "No name"} line={u.email} right={u.type ? TYPES[u.type] : "Not chosen"} rightLine={plural(weddings.get(u.id) ?? 0, "wedding")} />
        ))}
      </Rows>
    </>
  );
}

type WeddingSort = "new" | "date" | "guests";

function Weddings({ weddings, onOpen }: { weddings: readonly Wedding[]; onOpen: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [when, setWhen] = useState("all");
  const [sort, setSort] = useState<WeddingSort>("date");
  const needle = query.trim().toLowerCase();
  const past = (w: Wedding) => daysUntil(w.date) < 0;
  const rows = weddings
    .filter((w) => (when === "all" || (when === "past") === past(w)) && (!needle || `${couple(w)} ${w.owner} ${PRESETS[w.preset].name}`.toLowerCase().includes(needle)))
    // By date: the next wedding first, and the ones that are over after every one to come.
    .sort((a, b) => (sort === "new" ? b.createdAt - a.createdAt : sort === "guests" ? b.seats - a.seats : Number(past(a)) - Number(past(b)) || (past(a) ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date))));
  const pages = usePages(rows, PAGE, `${when} ${sort} ${needle}`);
  const over = weddings.filter(past).length;
  return (
    <>
      <Tools
        query={query}
        onQuery={setQuery}
        placeholder="Names, owner or design"
        sort={sort}
        onSort={(v) => setSort(v as WeddingSort)}
        sorts={[{ value: "date", label: "Soonest first" }, { value: "new", label: "Newest first" }, { value: "guests", label: "Most guests" }]}
        onExport={() =>
          downloadCsv("invitations.csv", [["For", "Date", "Design", "Owner", "Families", "Replied", "Seats", "Coming", "Made"], ...rows.map((w) => [couple(w), w.date, PRESETS[w.preset].name, w.owner, w.families, w.replied, w.seats, w.coming, day(w.createdAt)])])
        }
      />
      <FilterChips
        aria-label="Show invitations"
        value={when}
        onValueChange={setWhen}
        options={[
          { value: "all", label: "All", count: weddings.length },
          { value: "coming", label: "Upcoming", count: weddings.length - over },
          { value: "past", label: "Past", count: over },
        ]}
      />
      <Rows empty="No invitation matches" pages={pages} noun="invitations">
        {pages.rows.map((w) => (
          <RowButton key={w.id} onClick={() => onOpen(w.id)} leading={<InvitationThumb card={sampleCard(w.preset)} size="sm" className="w-9" />} title={couple(w)} line={`${day(w.date)}, by ${w.owner}`} right={w.families === 0 ? "No guests yet" : `${w.replied} of ${w.families} replied`} rightLine={daysLabel(w.date)} />
        ))}
      </Rows>
    </>
  );
}

function Tools({ query, onQuery, placeholder, sort, onSort, sorts, onExport }: { query: string; onQuery: (query: string) => void; placeholder: string; sort: string; onSort: (sort: string) => void; sorts: { value: string; label: string }[]; onExport: () => void }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 md:grid-cols-[minmax(0,1fr)_14rem_auto]">
      <SearchField hideLabel label="Search" value={query} onValueChange={onQuery} placeholder={placeholder} className="max-md:col-span-2" />
      <Select aria-label="Sort by" value={sort} onValueChange={onSort} options={sorts} />
      <Button variant="secondary" className="h-12" icon={<Download className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onExport}>
        CSV
      </Button>
    </div>
  );
}

function Rows({ empty, noun, pages, children }: { empty: string; noun: string; pages: Pick<ReturnType<typeof usePages>, "top" | "pager">; children: React.ReactNode }) {
  if (pages.pager.total === 0) return <EmptyState title={empty} description="Try another word, or show all." />;
  return (
    <div ref={pages.top} className="grid scroll-mt-24 gap-4">
      <ul className="-mx-2 grid">{children}</ul>
      <Pager {...pages.pager} noun={noun} />
    </div>
  );
}

function RowButton({ onClick, leading, title, line, right, rightLine }: { onClick: () => void; leading: React.ReactNode; title: string; line: string; right: string; rightLine: string }) {
  return (
    <li>
      <button type="button" aria-haspopup="dialog" onClick={onClick} className="group flex min-h-16 w-full items-center gap-4 rounded-lg px-2 py-2 text-left transition-colors duration-(--duration-fast) hover:bg-sunken">
        <span className="shrink-0">{leading}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{title}</span>
          <span className="block truncate text-label text-text-muted">{line}</span>
        </span>
        <span className="shrink-0 text-right text-label">
          <span className="block font-semibold">{right}</span>
          <span className="block text-text-muted">{rightLine}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-text-muted transition-transform duration-(--duration-base) group-hover:translate-x-0.5 max-sm:hidden" strokeWidth={1.75} aria-hidden />
      </button>
    </li>
  );
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    toast.error("Couldn't copy", { description: text });
  }
}

function PersonPanel({ data, person, onClose, onWedding }: { data: Overview; person: Person | null; onClose: () => void; onWedding: (id: string) => void }) {
  return (
    <Dialog open={person !== null} onOpenChange={(open) => !open && onClose()}>
      {person ? (
        <DialogContent title={person.name || "No name"} description={`Joined ${day(person.createdAt)}`}>
          <PersonDetails key={person.id} data={data} person={person} onWedding={onWedding} />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

function PersonDetails({ data, person, onWedding }: { data: Overview; person: Person; onWedding: (id: string) => void }) {
  const queryClient = useQueryClient();
  const setType = useMutation(
    orpc.account.setType.mutationOptions({
      onSuccess: async () => {
        toast.success("Saved");
        await queryClient.invalidateQueries({ queryKey: orpc.account.key() });
      },
      onError: (error) => toast.error("Couldn't change that", { description: error.message.replace("You look", "They look").replace("your account", "their account") }),
    }),
  );
  const signOut = useMutation(
    orpc.account.signOutUser.mutationOptions({
      onSuccess: ({ ended }) => toast.success(ended === 0 ? "They weren't signed in anywhere" : `Signed out of ${plural(ended, "device")}`, { description: ended === 0 ? undefined : "It can take five minutes to reach an open page." }),
      onError: (error) => toast.error("Couldn't sign them out", { description: error.message }),
    }),
  );
  const theirs = data.weddings.filter((w) => w.ownerId === person.id || w.partnerIds.includes(person.id));
  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-4">
        <PersonAvatar name={person.email} size={64} />
        <p className="min-w-0 break-all">{person.email}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`mailto:${person.email}`} className={buttonStyles({ variant: "secondary" })}>
          <Mail className="size-5" strokeWidth={1.75} aria-hidden /> Write to them
        </a>
        <Button variant="secondary" icon={<Copy className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => void copyText(person.email)}>
          Copy email
        </Button>
      </div>
      <div className="grid gap-2">
        <h3 className="text-label font-semibold">Uses it as</h3>
        <SegmentedControl aria-label="Uses it as" value={setType.isPending ? setType.variables.type : (person.type ?? "")} onValueChange={(type) => setType.mutate({ userId: person.id, type: type as AccountType })} options={TYPE_OPTIONS} />
      </div>
      <div className="grid gap-1">
        <h3 className="text-label font-semibold">{theirs.length === 0 ? "No invitations yet" : plural(theirs.length, "invitation")}</h3>
        <ul className="-mx-2">
          {theirs.map((w) => (
            <RowButton key={w.id} onClick={() => onWedding(w.id)} leading={<InvitationThumb card={sampleCard(w.preset)} size="sm" className="w-9" />} title={couple(w)} line={day(w.date)} right={w.ownerId === person.id ? "Owner" : "Partner"} rightLine={plural(w.families, "family", "families")} />
          ))}
        </ul>
      </div>
      <div className="grid justify-items-start gap-2 border-t border-border pt-5">
        <Button variant="secondary" loading={signOut.isPending} icon={<LogOut className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => signOut.mutate({ userId: person.id })}>
          Sign out everywhere
        </Button>
        <p className="text-label text-text-muted">For a lost phone. Nothing is deleted, and they can sign in again.</p>
      </div>
    </div>
  );
}

function WeddingPanel({ data, wedding, onClose, onPerson }: { data: Overview; wedding: Wedding | null; onClose: () => void; onPerson: (id: string) => void }) {
  const people = wedding ? [wedding.ownerId, ...wedding.partnerIds].flatMap((id) => data.users.find((u) => u.id === id) ?? []) : [];
  return (
    <Dialog open={wedding !== null} onOpenChange={(open) => !open && onClose()}>
      {wedding ? (
        <DialogContent title={couple(wedding)} description={`${day(wedding.date)}. ${daysLabel(wedding.date)}.`}>
          <div className="grid gap-6">
            <div className="flex items-center gap-5">
              <InvitationThumb card={sampleCard(wedding.preset)} size="sm" className="w-24 shrink-0" />
              <dl className="grid flex-1 gap-3">
                <Fact label="Design" value={PRESETS[wedding.preset].name} />
                <Fact label="Made" value={day(wedding.createdAt)} />
                <Fact label="Replies" value={wedding.families === 0 ? "No guests yet" : `${wedding.replied} of ${plural(wedding.families, "family", "families")}`} />
              </dl>
            </div>
            {wedding.seats > 0 ? (
              <div className="grid gap-2">
                <p className="text-label font-semibold">
                  {wedding.coming} of {plural(wedding.seats, "seat")} coming
                </p>
                <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-sunken">
                  <div className="h-full rounded-full bg-success" style={{ width: `${(wedding.coming / wedding.seats) * 100}%` }} />
                </div>
              </div>
            ) : null}
            <div className="grid gap-1">
              <h3 className="text-label font-semibold">Who looks after it</h3>
              <ul className="-mx-2">
                {people.map((u) => (
                  <RowButton key={u.id} onClick={() => onPerson(u.id)} leading={<PersonAvatar name={u.email} size={40} />} title={u.name || "No name"} line={u.email} right={u.id === wedding.ownerId ? "Owner" : "Partner"} rightLine={u.type ? TYPES[u.type] : "Not chosen"} />
                ))}
              </ul>
            </div>
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-label text-text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
