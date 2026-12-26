import { placeHall } from "@invite-me/api/invites/hall";
import { type AgeKey, type Arrangements, type People, type Tally, arrange, headline } from "@invite-me/api/invites/arrangements";
import { MEMBER_AGES } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { Button, EmptyState, SegmentedControl, Skeleton } from "@invite-me/ui/components";
import { Download, Printer, RotateCw } from "lucide-react";
import { useEffect, useMemo } from "react";

import { HallOnPaper } from "@/components/hall-view";
import { SeatingPlan } from "@/components/seating-plan";
import { type CsvRow, downloadCsv } from "@/lib/csv";
import { type Couple, RELATION_LABELS, seatCount, useCouple } from "@/lib/guest-labels";
import { seatingOf } from "@/lib/hall-seats";
import { useParties } from "@/lib/use-parties";
import { useHall, useHallChanges } from "@/lib/use-tables";

type Data = Arrangements<PartyView>;

const AGE_LABELS: Record<AgeKey, string> = { child: "Children", teen: "Teens", adult: "Adults", forties: "40s and older", elder: "Elders", unknown: "Age not said" };
const AGE_KEYS: readonly AgeKey[] = [...MEMBER_AGES, "unknown"];
const agesTotal = (people: People, age: AgeKey) => people[age].female + people[age].male + people[age].unknown;
const sideName = (side: 1 | 2 | null, couple: Couple) => (side === null ? "Not said" : `${couple[side - 1]}'s guests`);

const GROUPS = [
  { key: "women", label: "Women" },
  { key: "men", label: "Men" },
  { key: "adults", label: "Adults, man or woman not said" },
  { key: "teens", label: "Teens" },
  { key: "children", label: "Children" },
  { key: "unknown", label: "Age not known yet" },
] as const;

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
    ...AGE_KEYS.map((age): CsvRow => [AGE_LABELS[age], data.people.coming[age].female, data.people.coming[age].male, data.people.coming[age].unknown, agesTotal(data.people.coming, age), agesTotal(data.people.coming, age) + agesTotal(data.people.maybe, age)]),
    [],
    ...(couple ? [["Whose guest", "Coming", "If every maybe comes"], ...data.sides.map((s) => split(sideName(s.side, couple), s)), []] : []),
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

/** The hall on paper, and everything a caterer asks for as a spreadsheet. */
export function ArrangementActions({ eventId }: { eventId: string }) {
  const parties = useParties(eventId).data;
  const couple = useCouple(eventId);
  return (
    <div className="flex gap-2 text-text print:hidden">
      <Button variant="secondary" aria-label="Print" className="max-sm:w-11 max-sm:px-0" disabled={!parties} icon={<Printer className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => window.print()}>
        <span className="max-sm:hidden">Print</span>
      </Button>
      <Button variant="secondary" aria-label="Excel" className="max-sm:w-11 max-sm:px-0" disabled={!parties} icon={<Download className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => parties && downloadCsv("arrangements.csv", csvRows(arrange(parties), couple))}>
        <span className="max-sm:hidden">Excel</span>
      </Button>
    </div>
  );
}

export const ARRANGEMENT_VIEWS = ["guests", "tables", "map"] as const;
export type ArrangementView = (typeof ARRANGEMENT_VIEWS)[number];

export function FinalArrangements({ eventId, view, onView }: { eventId: string; view: ArrangementView; onView: (view: ArrangementView) => void }) {
  const parties = useParties(eventId);
  const hall = useHall(eventId);
  const changes = useHallChanges(eventId);
  const paper = useMemo(() => (hall.data && parties.data ? placeHall(hall.data) : null), [hall.data, parties.data]);
  usePrintInLight();

  if ((parties.isError && !parties.data) || (hall.isError && !hall.data)) {
    return (
      <EmptyState
        title="Couldn't load your arrangements"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" icon={<RotateCw className="size-5" aria-hidden />} onClick={() => {
              void parties.refetch();
              void hall.refetch();
            }}>
            Retry
          </Button>
        }
      />
    );
  }
  if (!parties.data || !hall.data || !paper) return <ArrangementsSkeleton />;

  const data = arrange(parties.data);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] [-webkit-print-color-adjust:exact] [print-color-adjust:exact] gap-4 print:gap-6">
      <Headcount data={data} />
      {hall.data.tables.length > 0 ? (
        <SegmentedControl
          aria-label="Show"
          value={view}
          onValueChange={(next) => onView(next as ArrangementView)}
          options={[
            { value: "guests", label: "Guests" },
            { value: "tables", label: "Tables" },
            { value: "map", label: "Hall map" },
          ]}
          className="max-w-md print:hidden"
        />
      ) : null}
      <SeatingPlan eventId={eventId} hall={hall.data} parties={parties.data} changes={changes} view={view} />
      <HallOnPaper hall={paper} seated={seatingOf(paper.tables, parties.data).seated} />
      <SeatingList data={data} />
    </div>
  );
}

/** On paper, the number a caterer asks for comes first, with what could still change it. */
function Headcount({ data: { coming, maybe, waiting } }: { data: Data }) {
  return (
    <div className="hidden gap-3 print:grid">
      {coming > 0 ? (
        <p className="flex items-baseline gap-x-4 font-ceremony text-heading leading-none">
          <span className="text-[5rem] leading-[0.8] tracking-[-0.04em]">{coming}</span>
          {coming === 1 ? "person coming" : "people coming"}
        </p>
      ) : (
        <p className="font-ceremony text-display leading-tight">Nobody has said yes yet</p>
      )}
      <p className="font-medium">
        {maybe > 0 ? `${coming + maybe} if every maybe comes. ` : ""}
        {waiting.guests > 0 ? `${waiting.guests} ${waiting.guests === 1 ? "guest hasn't" : "guests haven't"} answered, for ${seatCount(waiting.seats)}.` : coming + maybe > 0 ? "Every guest has answered." : ""}
      </p>
    </div>
  );
}

/** On paper, who sits at each table comes after the drawing of the hall. */
function SeatingList({ data }: { data: Data }) {
  return (
    <section aria-label="Who sits where" className="hidden grid-cols-3 gap-x-6 gap-y-6 print:grid">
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
              <li key={g.party.id} className="flex items-baseline justify-between gap-3 py-1.5">
                <span className="min-w-0 break-words font-medium">{g.party.displayName}</span>
                <span className="shrink-0 text-label tabular-nums text-text-muted">{g.coming > 0 ? g.coming : `${g.maybe} maybe`}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function ArrangementsSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading the hall" className="grid">
      <Skeleton className="h-[34rem] w-full rounded-xl" />
    </div>
  );
}
