import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

type Section = { heading: string; paragraphs?: readonly string[]; bullets?: readonly string[] };

/** Plain, readable legal copy in the same type and colours as the rest of the site. */
export function LegalArticle({ title, intro, updated, sections }: { title: string; intro: string; updated: string; sections: readonly Section[] }) {
  return (
    <article className="bg-betel">
      <div className="mx-auto w-full max-w-(--content-max) px-(--gutter) pt-6 pb-16 md:pb-24">
        <Link to="/" className="inline-flex items-center gap-2 font-label font-bold no-underline hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> Back home
        </Link>
        <h1 className="mt-8 font-ceremony text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] tracking-[-0.025em]">{title}</h1>
        <p className="mt-4 text-label text-text-muted">Updated {updated}</p>
        <p className="mt-8 max-w-[62ch] text-lead font-semibold">{intro}</p>
        <div className="mt-12 grid max-w-[68ch] gap-9 border-t-[3px] border-text pt-10">
          {sections.map((section) => (
            <section key={section.heading} className="grid gap-3">
              <h2 className="font-ceremony text-[clamp(1.5rem,3vw,2.25rem)] leading-tight">{section.heading}</h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="text-body leading-relaxed">{paragraph}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-2 pl-6 text-body leading-relaxed">
                  {section.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
