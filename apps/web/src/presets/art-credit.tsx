import type { PresetId } from "@invite-me/api/invites/card";

import { useCopy } from "./copy";

type Source = { author: string; url: string };

/** Artwork whose licence asks for the author to be named where it is shown. The full record is each preset's CREDITS.md. */
const CREDITS: Partial<Record<PresetId, { from: "creditPaper" | "creditFaces"; sources: readonly Source[]; licence: string; licenceUrl: string }>> = {
  "beira-dusk": {
    from: "creditPaper",
    sources: [
      { author: "Ankur Panchbudhe", url: "https://www.flickr.com/photos/28747587@N00/22760207473" },
      { author: "sergei.gussev", url: "https://www.flickr.com/photos/133200397@N03/32444157377" },
      { author: "D-Stanley", url: "https://www.flickr.com/photos/79721788@N00/44405479521" },
      { author: "Tiomax80", url: "https://www.flickr.com/photos/69062568@N02/14277461204" },
    ],
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
  },
  "sanni-tiles": {
    from: "creditFaces",
    sources: [{ author: "Jerzy Strzelecki", url: "https://commons.wikimedia.org/wiki/File:Ambalangoda-mask2(js).jpg" }],
    licence: "CC BY 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by/3.0/",
  },
};

/** Names the people whose work a design is made from. Nothing for designs that owe no credit. */
export function ArtCredit({ preset, className }: { preset: PresetId; className?: string }) {
  const { c } = useCopy();
  const credit = CREDITS[preset];
  if (!credit) return null;
  return (
    <p className={className}>
      {c[credit.from]}{" "}
      {credit.sources.map((s, i) => (
        <span key={s.url}>
          {i === 0 ? "" : i === credit.sources.length - 1 ? c.creditAnd : ", "}
          <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            {s.author}
          </a>
        </span>
      ))}
      ,{" "}
      <a href={credit.licenceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {credit.licence}
      </a>
      .
    </p>
  );
}
