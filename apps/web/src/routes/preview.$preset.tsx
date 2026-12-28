import type { Card } from "@invite-me/api/invites/card";
import { PRESETS as PRESET_IDS, type PresetId } from "@invite-me/api/invites/card";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { PRESETS } from "@/presets";
import { NO_GUEST, SAMPLE_PARTY, sampleCard, triedCard, triedWords } from "@/presets/sample";
import { THUMBS, swatchOption } from "@/presets/thumbs";

/**
 * A design shown at the size of the window it is in. `?lite=1` is the light version for small
 * previews. Inside the card editor's iframe the parent sends the host's draft as they type.
 */
export const Route = createFileRoute("/preview/$preset")({
  // Drawn in the browser only: every preview frame is a request, and rendering art on the server costs CPU.
  ssr: false,
  validateSearch: triedWords.extend({ lite: z.coerce.boolean().optional(), print: z.coerce.boolean().optional(), poster: z.coerce.boolean().optional(), variant: z.string().optional(), look: z.record(z.string(), z.string()).optional() }),
  head: () => ({ meta: [{ title: "Preview" }, { name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: ({ params }) => {
    if (!(PRESET_IDS as readonly string[]).includes(params.preset)) throw notFound();
  },
  pendingComponent: () => null,
  component: Preview,
});

/** Answers the PDF maker with a picture of this page. */
async function draw({ id, scale }: { id: number; scale: number }) {
  const answer = (reply: Record<string, unknown>, transfer: Transferable[] = []) =>
    window.parent.postMessage({ type: "invite-preview-picture", id, ...reply }, window.location.origin, transfer);
  try {
    const { drawPage } = await import("@/lib/card-picture");
    const picture = await drawPage(scale);
    answer(picture, [picture.jpeg]);
  } catch (error) {
    answer({ error: error instanceof Error ? error.message : "The card could not be drawn." });
  }
}

function Preview() {
  const id = Route.useParams().preset as PresetId;
  const { lite: liteParam, print, look, poster, variant, ...words } = Route.useSearch();
  const lite = liteParam || print;
  const [answer, setAnswer] = useState("pending");
  const [draft, setDraft] = useState<Card | null>(null);
  const [guest, setGuest] = useState<typeof SAMPLE_PARTY | null>(null);
  const [fromParent, setFromParent] = useState(false);
  const [plays, setPlays] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let heard = false;
    const hello = () => window.parent?.postMessage({ type: "invite-preview-ready" }, window.location.origin);
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "invite-preview-play") {
        setPlaying(true);
        if (e.data.afresh) setPlays((n) => n + 1);
      }
      if (e.data?.type === "invite-preview-draw") void draw(e.data as { id: number; scale: number });
      if (e.data?.type !== "invite-preview") return;
      setDraft(e.data.card as Card);
      setGuest((e.data.party as typeof SAMPLE_PARTY | undefined) ?? null);
      setFromParent(true);
      // Whichever side woke up last, the parent learns that this page is listening.
      if (!heard) hello();
      heard = true;
    };
    window.addEventListener("message", onMessage);
    hello();
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // The poster alone, filling the window, for `scripts/seo-assets.ts` to photograph.
  if (poster) {
    const Art = THUMBS[id];
    const option = swatchOption(id);
    return (
      <div className="@container relative h-svh w-full overflow-hidden">
        <Art card={sampleCard(id, option && variant ? { [option.key]: variant } : {})} size="lg" />
      </div>
    );
  }

  const card = draft ?? triedCard(id, look ?? {}, words);
  const { GuestPage } = PRESETS[card.preset] ?? PRESETS[id];
  // A card sent by its owner is the truth: no guest means no guest, not a sample one. Only a page
  // that nothing has spoken to (the design catalogue) borrows the sample so the card looks alive.
  const party = fromParent ? (guest ?? NO_GUEST) : SAMPLE_PARTY;
  // The parent asks for a play once it has uncovered this page. Starting afresh, when there was no cover, lets the opening be seen from its first frame,
  // and designs that open on a tap open by themselves.
  return <GuestPage key={plays} card={card} party={party} answer={answer} lite={lite} print={print} autoplay={playing} onAnswer={(s) => setAnswer(s)} />;
}
