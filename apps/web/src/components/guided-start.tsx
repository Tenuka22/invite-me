import { type Side } from "@invite-me/api/invites/party";
import { type Card, type PresetId, type Occasion, occasionOf, ROLE_NAMES } from "@invite-me/api/invites/card";
import { Button, FilterChips } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";

import { TextField } from "@/components/card-fields";
import { toAge } from "@/components/card-groups";
import { InvitationCard } from "@/components/invitation-card";
import { useAccount } from "@/lib/account";
import { track } from "@/lib/analytics";
import { toSide } from "@/lib/guest-labels";
import { sampleCard } from "@/presets/sample";
import { client, orpc } from "@/utils/orpc";

type Key = "name1" | "name2" | "age" | "host" | "date" | "venueName" | "city";
/** What was typed, as text. The age becomes a number only when the card is made. */
type Answers = Partial<Record<Key, string>>;

/** One screen of questions at a time. Skip keeps the sample words for that step. */
const STEPS: Record<Occasion, { title: string; keys: Key[] }[]> = {
  wedding: [
    { title: "Who is getting married?", keys: ["name1", "name2"] },
    { title: "When is the day?", keys: ["date"] },
    { title: "Where is it?", keys: ["venueName", "city"] },
  ],
  birthday: [
    { title: "Whose birthday is it?", keys: ["name1", "age"] },
    { title: "Who is inviting?", keys: ["host"] },
    { title: "When is the party?", keys: ["date"] },
    { title: "Where is it?", keys: ["venueName", "city"] },
  ],
};

/** Shown grey in an empty box. The card beside it wears the sample words until these are typed. */
const EXAMPLES: Record<Key, string | undefined> = { name1: "Binuri", name2: "Sameera", age: "5", host: "Mr. & Mrs. Perera", date: undefined, venueName: "The Kingsbury", city: "Colombo" };

const LABELS: Record<Key, string> = { name1: "First name", name2: "Second name", age: "Age they are turning", host: "Host or family", date: "Date", venueName: "Venue", city: "City" };

/** Same limits as the card schema, so the field stops where the save would fail. */
const MAX: Partial<Record<Key, number>> = { name1: 40, name2: 40, age: 3, host: 80, venueName: 80, city: 60 };

/** The card fields these answers fill. A box left empty keeps the sample words. */
function toCard({ age, host, ...text }: Answers): Partial<Card> {
  return { ...text, ...(age ? { age: toAge(age) } : {}), ...(host ? { hostLine1: host } : {}) };
}

/** Walks a new invitation through a few plain questions, with the card drawn beside them. Create and save happen in one step at the end. */
export function GuidedStart({ preset, look, onCreated }: { preset: PresetId; look?: Card["look"]; onCreated?: () => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const base = sampleCard(preset, look ?? {});
  const occasion = occasionOf({ preset });
  const steps = STEPS[occasion];
  // A planner takes no role on the invitation; anyone else says which they are.
  const personal = useAccount().data?.type === "personal";
  const [role, setRole] = useState<Side | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const last = index === steps.length - 1;

  const value = (key: Key) => answers[key] ?? "";
  /** Only what was really written: a box left empty keeps the sample. */
  const written = Object.fromEntries(Object.entries(answers).filter(([, text]) => text.trim())) as Answers;
  const draft: Card = { ...base, ...toCard(written) };

  const create = useMutation({
    mutationFn: async (words: Answers) => {
      const made = await client.invitations.create({ preset, look: look ?? {}, ...(role ? { as: role } : {}) });
      // The invitation exists even if the words cannot be saved; the caller says which happened.
      try {
        await client.invitations.save({ id: made.id, card: { ...made.card, ...toCard(words) }, rev: made.rev });
        return { id: made.id, saved: true };
      } catch {
        return { id: made.id, saved: false };
      }
    },
    onSuccess: async ({ id, saved }) => {
      await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
      track("invitation_created", { preset });
      onCreated?.();
      if (saved) toast.success("Invitation created and saved");
      else toast.error("Invitation created, but your words were not saved", { description: "Open it and enter them again on the next screen." });
      await navigate({ to: "/invitations/$id/edit", params: { id } });
    },
    onError: (failure) => toast.error("Could not create the invitation", { description: failure.message }),
  });

  function problem(key: Key): string | null {
    if (key === "name1" || key === "name2") return value(key).trim() ? null : "Enter a name.";
    if (key === "age") return !value(key) || toAge(value(key)) ? null : "Enter an age from 1 to 130, or leave it empty.";
    if (key === "date") return /^\d{4}-\d{2}-\d{2}$/.test(value(key)) ? null : "Pick a date.";
    return null;
  }

  function next() {
    const bad = steps[index].keys.map(problem).find(Boolean);
    if (bad) {
      setError(bad);
      return;
    }
    setError(null);
    if (last) create.mutate(written);
    else setIndex(index + 1);
  }

  function skip() {
    const rest = { ...written };
    for (const key of steps[index].keys) delete rest[key];
    setAnswers(rest);
    setError(null);
    if (last) create.mutate(rest);
    else setIndex(index + 1);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    next();
  }

  return (
    <form onSubmit={submit} className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-14">
      <div className="grid content-start gap-6">
        <p className="text-label text-text-muted">Step {index + 1} of {steps.length}</p>
          <>
            <h2 key={index} className="text-balance font-ceremony text-display-lg leading-tight [animation:letter-rise_450ms_var(--ease-out)_backwards]">{steps[index].title}</h2>
            <div className="grid gap-4">
              {steps[index].keys.map((key, i) => (
                <TextField
                  key={key}
                  label={occasion === "birthday" && key === "name1" ? "Name" : LABELS[key]}
                  value={value(key)}
                  max={MAX[key]}
                  placeholder={occasion === "birthday" && key === "name1" ? "Senuli" : EXAMPLES[key]}
                  type={key === "date" ? "date" : key === "age" ? "number" : undefined}
                  inputMode={key === "age" ? "numeric" : undefined}
                  autoFocus={i === 0}
                  onChange={(text) => {
                    setError(null);
                    setAnswers((prev) => ({ ...prev, [key]: text }));
                  }}
                />
              ))}
            </div>
          </>
        {index === 0 && personal ? (
          <div className="grid gap-2">
            <p className="text-label font-semibold">Which are you?</p>
            <FilterChips aria-label="Which are you" optional value={role ? String(role) : ""} onValueChange={(v) => setRole(toSide(v))} options={ROLE_NAMES[occasion].map((label, i) => ({ value: String(i + 1), label }))} />
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-label text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          {index > 0 ? (
            <Button type="button" variant="ghost" onClick={() => setIndex(index - 1)}>
              Back
            </Button>
          ) : null}
          <Button type="submit" size="lg" loading={create.isPending}>
            {last ? "Make my card" : "Next"}
          </Button>
          <Button type="button" variant="ghost" size="lg" disabled={create.isPending} onClick={skip}>
            Skip
          </Button>
        </div>
      </div>
      <div className="mx-auto w-[min(100%,20rem,46svh)] md:w-[min(22rem,40svh)]">
        <InvitationCard card={draft} mode="print" />
      </div>
    </form>
  );
}
