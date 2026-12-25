import { type AgeKey, type Arrangements, type People, type Placed, type Tally, arrange, headline } from "@invite-me/api/invites/arrangements";
import { GENDERS, MEMBER_AGES } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { Button, EmptyState, Skeleton, SegmentedControl, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@invite-me/ui/components";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { Download, Printer, RotateCw } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";

import { EditGuestDialog } from "@/components/add-guest-dialog";
import { FloorPlan } from "@/components/floor-plan";
import { Leaf } from "@/components/betel";
import { PersonFigure } from "@/components/guest-people";
import { type CsvRow, downloadCsv } from "@/lib/csv";
import { type Couple, RELATION_LABELS, peopleCount, seatCount, useCouple } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";

type Data = Arrangements<PartyView>;

const AGE_ROWS: { age: AgeKey; label: string }[] = [...MEMBER_AGES.map((age) => ({ age, label: age === "child" ? "Children" : age === "forties" ? "40s and older" : age === "teen" ? "Teens" : age === "elder" ? "Elders" : "Adults" })), { age: "unknown", label: "Age not said" }];

const GROUPS = [
  { key: "women", label: "Women" },
  { key: "men", label: "Men" },
  { key: "adults", label: "Adults, man or woman not said" },
  { key: "teens", label: "Teens" },
  { key: "children", label: "Children" },
  { key: "unknown", label: "Age not known yet" },
] as const;
type GroupKey = (typeof GROUPS)[number]["key"];

/** The drawings for one caterer's group: one entry per person, matching `headline`. */
function faces(people: People, group: GroupKey) {
  const ages = group === "teens" ? (["teen"] as const) : group === "children" ? (["child"] as const) : group === "unknown" ? (["unknown"] as const) : (["adult", "forties", "elder"] as const);
  const genders = group === "women" ? (["female"] as const) : group === "men" ? (["male"] as const) : group === "adults" ? (["unknown"] as const) : ([...GENDERS, "unknown"] as const);
  return ages.flatMap((age) => genders.flatMap((gender) => Array.from({ length: people[age][gender] }, () => ({ age: age === "unknown" ? null : age, gender: gender === "unknown" ? null : gender }))));
}

const agesTotal = (people: People, age: AgeKey) => people[age].female + people[age].male + people[age].unknown;
const sideName = (side: 1 | 2 | null, couple: Couple | null) => (side === null ? "Not said" : couple ? `${couple[side - 1]}'s guests` : `Side ${side}`);

function csvRows(data: Data, couple: Couple | null): CsvRow[] {
  const coming = headline(data.people.coming);
  const maybe = headline(data.people.maybe);
  const split = (label: string, t: Tally): CsvRow => [label, t.coming, t.coming + t.maybe];
  return [
    ["People", "Coming", "If every maybe comes"],
    split("Everyone", data),
    ...GROUPS.map((g): CsvRow => [g.label, coming[g.key], coming[g.key] + maybe[g.key]]),
    [],
    ["Age", "Female", "Male", "Not said", "Coming", "If every maybe comes"],
    ...AGE_ROWS.map(({ age, label }): CsvRow => [label, data.people.coming[age].female, data.people.coming[age].male, data.people.coming[age].unknown, agesTotal(data.people.coming, age), agesTotal(data.people.coming, age) + agesTotal(data.people.maybe, age)]),
    [],
    ["Whose guest", "Coming", "If every maybe comes"],
    ...data.sides.map((s) => split(sideName(s.side, couple), s)),
    [],
    ["How you know them", "Coming", "If every maybe comes"],
    ...data.relations.map((r) => split(r.relation ? RELATION_LABELS[r.relation] : "Not said", r)),
    [],
    ["Table", "Guest", "Coming", "Maybe", "People without full details"],
    ...data.tables.flatMap((table) => table.guests.map((g): CsvRow => [table.label ?? "No table yet", g.party.displayName, g.coming, g.maybe, g.untold])),
    [],
    ["No answer yet", `${data.waiting.guests} guests`, `${data.waiting.seats} seats`],
  ];
}

/** A dark screen theme would print pale ink on white paper, so the page prints in the light one. */
function usePrintInLight() {
  useEffect(() => {
    const root = document.documentElement;
    let dark = false;
    const before = () => {
      dark = root.classList.contains("dark");
      root.classList.remove("dark");
    };
    const after = () => root.classList.toggle("dark", dark);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid content-start gap-3 border-t border-border pt-4 print:pt-2">
      <h2 className="break-after-avoid font-ceremony text-heading leading-tight">{title}</h2>
      {note ? <p className="max-w-[60ch] text-label text-text-muted">{note}</p> : null}
      {children}
    </section>
  );
}

const ROW = "flex items-baseline justify-between gap-3 py-2 break-inside-avoid";

function Split({ rows }: { rows: (Tally & { label: string })[] }) {
  return (
    <table className="w-full border-collapse text-left tabular-nums">
      <thead className="text-label text-text-muted">
        <tr>
          <th className="py-1 font-medium">
            <span className="sr-only">Group</span>
          </th>
          <th className="w-20 py-1 text-right font-medium">Coming</th>
          <th className="w-28 py-1 text-right font-medium">With maybes</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="break-inside-avoid border-t border-border">
            <th scope="row" className="py-2 pr-2 font-semibold">
              {r.label}
            </th>
            <td className="py-2 text-right font-bold">{r.coming}</td>
            <td className="py-2 text-right text-text-muted">{r.coming + r.maybe}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Everyone coming, one face each, in the groups a caterer asks for. Maybes stand behind, ringed in turmeric. */
function Gathering({ data }: { data: Data }) {
  let order = 0;
  return (
    <ul className="divide-y divide-border">
      {GROUPS.map(({ key, label }) => {
        const sure = faces(data.people.coming, key);
        const maybe = faces(data.people.maybe, key);
        if (sure.length + maybe.length === 0) return null;
        return (
          <li key={key} className="grid break-inside-avoid gap-2 py-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-4">
            <p className="flex items-baseline gap-3 sm:content-start">
              <span className="min-w-12 font-ceremony text-display-lg leading-none tabular-nums">{sure.length}</span>
              <span className="grid font-bold leading-snug">
                {label}
                {maybe.length > 0 ? <span className="text-label font-medium text-text-muted">{maybe.length} more maybe</span> : null}
              </span>
            </p>
            <div aria-hidden className="flex flex-wrap content-center gap-1">
              {[...sure, ...maybe].map((face, i) => {
                const wait = { "--wait": `${Math.min(order++ * 12, 700)}ms` } as CSSProperties;
                const unsure = i >= sure.length;
                return (
                  <span key={i} style={wait} className={unsure ? "rounded-full border-2 border-dashed border-turmeric" : "rounded-full border-2 border-transparent"}>
                    {key === "unknown" ? <Leaf state={unsure ? "maybe" : "coming"} className="size-8" /> : <PersonFigure age={face.age} gender={face.gender} name="" className="size-8 [&>span]:delay-(--wait)" />}
                  </span>
                );
              })}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ToFill({ guests, onEdit }: { guests: Placed<PartyView>[]; onEdit: (id: string) => void }) {
  return (
    <ul className="divide-y divide-border">
      {guests.map(({ party, untold, unsureWho }) => (
        <li key={party.id} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
          <span className="min-w-0 flex-1">
            <span className="block break-words font-ceremony text-title leading-tight">{party.displayName}</span>
            <span className="text-label text-text-muted">
              {unsureWho ? `Only ${party.confirmedSeats} of ${party.seats} are coming, and we don't know which` : party.rsvp === "yes" && party.confirmedSeats < party.seats ? `Only ${party.confirmedSeats} of ${party.seats} are coming. Describe everyone for a closer count.` : `${peopleCount(untold)} missing an age, or female or male`}
            </span>
          </span>
          {unsureWho ? null : (
            <Button variant="secondary" className="print:hidden" aria-label={`Add details for ${party.displayName}`} onClick={() => onEdit(party.id)}>
              Add details
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function FinalArrangements({ eventId }: { eventId: string }) {
  const parties = useParties(eventId);
  const couple = useCouple(eventId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [view, setView] = useState<"tables" | "numbers">("tables");
  usePrintInLight();

  if (parties.isError && !parties.data) {
    return (
      <EmptyState
        title="Couldn't load your guests"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" icon={<RotateCw className="size-5" aria-hidden />} onClick={() => void parties.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }
  if (!parties.data) return <ArrangementsSkeleton />;

  const data = arrange(parties.data);
  const everyone = data.coming + data.maybe;
  const waiting = data.waiting.guests > 0 ? `${data.waiting.guests} ${data.waiting.guests === 1 ? "guest hasn't" : "guests haven't"} answered (${seatCount(data.waiting.seats)}). They are not counted here.` : "Every guest has answered.";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-7 [-webkit-print-color-adjust:exact] [print-color-adjust:exact] print:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <SegmentedControl aria-label="Show" value={view} onValueChange={(v) => setView(v === "numbers" ? "numbers" : "tables")} options={[{ value: "tables", label: "Tables" }, { value: "numbers", label: "Numbers" }]} className="w-full sm:w-72" />
        <div className="flex gap-2">
          <Button variant="secondary" icon={<Printer className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => window.print()}>
            Print
          </Button>
          <Button variant="secondary" icon={<Download className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => downloadCsv("arrangements.csv", csvRows(data, couple))}>
            Excel
          </Button>
        </div>
      </div>

      <div className={view === "tables" ? "hidden print:block" : undefined}>
        <div className="grid gap-2">
          <p className="flex flex-wrap items-baseline gap-x-4 text-lead font-bold">
            <AnimatedNumber value={data.coming} startOnView={false} className="font-ceremony text-[4.5rem] leading-none tracking-[-0.03em] print:text-[5rem]" />
            {data.coming === 1 ? "person coming" : "people coming"}
          </p>
          <p className="text-body font-semibold">{data.maybe > 0 ? `${everyone} if every maybe comes.` : "Nobody is a maybe."}</p>
          <p className="text-body text-text-muted">{waiting}</p>
        </div>
      </div>
      {view === "tables" ? <FloorPlan eventId={eventId} /> : null}

      {view === "tables" ? (
        <div className="hidden print:block">
          <Section title="Tables">
            <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-x-6">
              {data.tables.map((table) => (
                <div key={table.label ?? ""} className="break-inside-avoid content-start">
                  <h3 className="flex items-baseline justify-between gap-3 border-b border-text pb-1">
                    <span className="break-words font-ceremony text-title leading-tight">{table.label ?? "No table yet"}</span>
                    <span className="shrink-0 text-label font-bold tabular-nums">
                      {table.coming}
                      {table.maybe > 0 ? `, ${table.maybe} maybe` : ""}
                    </span>
                  </h3>
                  <ul className="divide-y divide-border">
                    {table.guests.map((g) => (
                      <li key={g.party.id} className={`${ROW} min-h-11 items-center`}>
                        <span className="min-w-0 break-words font-medium">{g.party.displayName}</span>
                        <span className="shrink-0 text-label tabular-nums text-text-muted">{g.coming > 0 ? g.coming : `${g.maybe} maybe`}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        </div>
      ) : null}

      {view === "numbers" && everyone > 0 ? (
        <>
          <Section title="Who is coming">
            <Gathering data={data} />
          </Section>

          <Section title="By age">
            <Table density="compact" className="min-w-0 text-label sm:text-body [&_td]:px-1.5 [&_th]:static [&_th]:whitespace-normal [&_th]:px-1.5">
              <TableHeader>
                <TableRow>
                  <TableHead>Age</TableHead>
                  <TableHead numeric>Female</TableHead>
                  <TableHead numeric>Male</TableHead>
                  <TableHead numeric>Not said</TableHead>
                  <TableHead numeric>Coming</TableHead>
                  <TableHead numeric>With maybes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {AGE_ROWS.filter((r) => agesTotal(data.people.coming, r.age) + agesTotal(data.people.maybe, r.age) > 0).map(({ age, label }) => (
                  <TableRow key={age}>
                    <TableCell className="font-semibold">{label}</TableCell>
                    <TableCell numeric>{data.people.coming[age].female}</TableCell>
                    <TableCell numeric>{data.people.coming[age].male}</TableCell>
                    <TableCell numeric>{data.people.coming[age].unknown}</TableCell>
                    <TableCell numeric className="font-bold">
                      {agesTotal(data.people.coming, age)}
                    </TableCell>
                    <TableCell numeric>{agesTotal(data.people.coming, age) + agesTotal(data.people.maybe, age)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>

          <div className="grid gap-10 md:grid-cols-2 print:grid-cols-2 print:gap-6">
            <Section title="Whose guests">
              <Split rows={data.sides.map((s) => ({ ...s, label: sideName(s.side, couple) }))} />
            </Section>
            <Section title="How you know them">
              <Split rows={data.relations.map((r) => ({ ...r, label: r.relation ? RELATION_LABELS[r.relation] : "Not said" }))} />
            </Section>
          </div>

          {data.toFill.length > 0 ? (
            <Section title="Still to fill in" note="These people are counted, but not in every group. Add what you know for a closer caterer's count.">
              <ToFill guests={data.toFill} onEdit={setEditingId} />
            </Section>
          ) : null}
        </>
      ) : null}

      <EditGuestDialog eventId={eventId} party={parties.data.find((p) => p.id === editingId) ?? null} onClose={() => setEditingId(null)} />
    </div>
  );
}

export function ArrangementsSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Counting your guests" className="grid gap-10">
      <Skeleton className="h-[clamp(8rem,16vw,12rem)] w-full max-w-md" />
      <div className="grid gap-4 border-t border-border pt-4">
        <Skeleton className="h-8 w-48" />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}
