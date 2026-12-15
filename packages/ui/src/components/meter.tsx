import { cn } from "@invite-me/ui/lib/utils";

export type MeterTone = "success" | "warning" | "danger" | "neutral";
export type MeterSegment = { label: string; value: number; tone: MeterTone };

/** Maybe is striped so the bar never relies on colour alone. */
const STRIPES = { backgroundImage: "repeating-linear-gradient(45deg, var(--warning) 0 4px, var(--surface-raised) 4px 7px)" };
const fillStyle = (tone: MeterTone) => (tone === "warning" ? STRIPES : undefined);

const FILL: Record<MeterTone, string> = {
  success: "bg-success",
  warning: "",
  danger: "bg-danger",
  neutral: "bg-text-muted",
};

/**
 * A stacked bar of answers out of a total (guests replied). The first segment is the headline figure:
 * "38 of 80 guests coming" reads `segments[0]` with `label` "coming". Remaining space is "not answered".
 * The bar is one image with a full text summary; the legend is real text beside it.
 * Keep at most three tones so the segments stay distinct without colour alone (the legend names each one).
 */
export function Meter({
  segments,
  total,
  unit,
  label,
  className,
}: {
  segments: readonly MeterSegment[];
  total: number;
  unit: { one: string; other: string };
  /** The word after the headline count, e.g. "coming". */
  label: string;
  className?: string;
}) {
  const unitWord = total === 1 ? unit.one : unit.other;
  const [headline] = segments;
  const unanswered = total - segments.reduce((sum, s) => sum + s.value, 0);
  const summary = [
    headline ? `${headline.value} of ${total} ${unitWord} ${label}` : `${total} ${unitWord}`,
    ...segments.map((s) => `${s.value} ${s.label.toLowerCase()}`),
    `${unanswered} not answered`,
  ].join(". ");

  return (
    <div className={cn("grid gap-3", className)}>
      {headline ? (
        <p className="text-title font-semibold text-text">
          <span className="text-heading tabular-nums">{headline.value}</span> <span className="font-normal text-text-muted">of {total} {unitWord} {label}</span>
        </p>
      ) : null}
      <div role="img" aria-label={summary} className="flex h-2.5 gap-0.5 overflow-hidden rounded-sm bg-sunken">
        {segments.map((s) =>
          s.value > 0 ? (
            <span key={s.label} className={cn("h-full rounded-sm", FILL[s.tone])} style={{ ...fillStyle(s.tone), width: `${(s.value / total) * 100}%` }} />
          ) : null,
        )}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-label">
        {segments.filter((s, i) => i === 0 || s.value > 0).map((s) => (
          <li key={s.label} className="inline-flex items-center gap-2">
            <span className={cn("size-2.5 shrink-0 rounded-sm", FILL[s.tone])} style={fillStyle(s.tone)} aria-hidden />
            <span className="inline-block text-text-muted first-letter:uppercase">{s.label}</span>
            <span className="font-medium tabular-nums text-text">{s.value}</span>
          </li>
        ))}
        {unanswered > 0 ? <li className="inline-flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-sm bg-sunken ring-1 ring-border-strong ring-inset" aria-hidden />
          <span className="text-text-muted">Not answered</span>
          <span className="font-medium tabular-nums text-text">{unanswered}</span>
        </li> : null}
      </ul>
    </div>
  );
}
