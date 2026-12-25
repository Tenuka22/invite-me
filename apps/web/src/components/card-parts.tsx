import { type Card, secondVenue, venueDetails } from "@invite-me/api/invites/card";
import { useEffect, useMemo, useRef, useState } from "react";

import type { GroupId } from "@/components/card-groups";
import { InvitationCard } from "@/components/invitation-card";

/** Which panel owns each piece of text on the card. Earlier groups win when a click hits both. */
const ORDER: GroupId[] = ["names", "venue", "date", "hosts", "wording", "events", "contacts"];

/** Short words only: a two-letter needle would match almost anything. */
function words(card: Card): Record<GroupId, string[]> {
  const month = new Date(`${card.date}T00:00:00`).toLocaleString("en", { month: "long" });
  const second = secondVenue(card);
  const all: Record<GroupId, string[]> = {
    design: [],
    opening: [],
    note: [],
    names: [card.name1, card.name2],
    venue: [card.venueName, card.city, ...venueDetails(card).map((d) => d.value), ...(second ? [second.name, second.city, second.time] : [])],
    date: [card.timeFrom, card.timeTo, month],
    hosts: [card.hostLine1, card.hostLine2],
    wording: [card.requestLine, card.occasionLine],
    events: card.subEvents.map((e) => e.label),
    contacts: card.rsvpContacts.map((c) => c.name),
  };
  for (const id of Object.keys(all) as GroupId[]) {
    all[id] = [...new Set(all[id].map((w) => w.trim().toLowerCase()).filter((w) => w.length >= 3))];
  }
  return all;
}

/** Text of an element, squeezed. Long blocks are skipped: they contain everything, so they say nothing about one part. */
function textOf(el: Element): string {
  const text = (el.textContent ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  return text.length > 0 && text.length <= 160 ? text : "";
}

function groupAt(doc: Document, table: Record<GroupId, string[]>, x: number, y: number): { group: GroupId; el: Element } | null {
  for (const el of doc.elementsFromPoint(x, y)) {
    const text = textOf(el);
    if (!text) continue;
    for (const group of ORDER) {
      if (table[group].some((w) => text.includes(w))) return { group, el };
    }
  }
  return null;
}

/** The smallest element that shows a panel's text, so the highlight hugs the words rather than the block. */
function elementFor(doc: Document, table: Record<GroupId, string[]>, group: GroupId): Element | null {
  let best: { el: Element; size: number } | null = null;
  for (const el of doc.body.querySelectorAll("*")) {
    const text = textOf(el);
    if (!text || !table[group].some((w) => text.includes(w))) continue;
    if (!best || text.length < best.size) best = { el, size: text.length };
  }
  return best?.el ?? null;
}

type Box = { left: number; top: number; width: number; height: number };

/** The element's box in the overlay's own coordinates, scaled from the frame's artwork size. */
function boxOf(el: Element, frame: HTMLIFrameElement, overlay: DOMRect): Box {
  const f = frame.getBoundingClientRect();
  const k = f.width / frame.offsetWidth;
  const r = el.getBoundingClientRect();
  return { left: f.left - overlay.left + r.left * k, top: f.top - overlay.top + r.top * k, width: r.width * k, height: r.height * k };
}

/**
 * The live card where each part can be clicked to open its panel. The card is drawn in an iframe, so the
 * overlay reads the artwork's own elements under the pointer. It is hidden from assistive tech: the panel
 * list does the same job for keyboard users.
 */
export function LiveCardParts({ card, active, onPick }: { card: Card; active: GroupId | null; onPick: (group: GroupId) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ group: GroupId; el: Element } | null>(null);
  const table = useMemo(() => words(card), [card]);
  const [activeEl, setActiveEl] = useState<Element | null>(null);

  // The panel that is open gets a faint outline on its part, so the host can see what they are editing.
  useEffect(() => {
    const doc = wrap.current?.querySelector("iframe")?.contentDocument;
    setActiveEl(active && doc ? elementFor(doc, table, active) : null);
  }, [active, table]);

  function docAndFrame() {
    const frame = wrap.current?.querySelector("iframe");
    const doc = frame?.contentDocument;
    return frame && doc ? { frame, doc } : null;
  }

  function locate(event: { clientX: number; clientY: number }) {
    const found = docAndFrame();
    if (!found) return null;
    const f = found.frame.getBoundingClientRect();
    const k = f.width / found.frame.offsetWidth;
    return groupAt(found.doc, table, (event.clientX - f.left) / k, (event.clientY - f.top) / k);
  }

  const overlay = wrap.current?.getBoundingClientRect();
  const shown = hover?.el ?? activeEl;
  const frame = wrap.current?.querySelector("iframe");
  const box = overlay && frame && shown ? boxOf(shown, frame, overlay) : null;

  return (
    <div ref={wrap} className="relative w-full">
      <InvitationCard card={card} mode="print" />
      <div
        aria-hidden
        className="absolute inset-0 cursor-pointer"
        onPointerMove={(event) => setHover(locate(event))}
        onPointerLeave={() => setHover(null)}
        onClick={(event) => {
          const hit = locate(event);
          if (hit) onPick(hit.group);
        }}
      />
      {box ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-md border border-dashed border-border-strong bg-text/5 transition-[left,top,width,height] duration-(--duration-fast) ease-(--ease-out) motion-reduce:transition-none"
          style={box}
        />
      ) : null}
    </div>
  );
}
