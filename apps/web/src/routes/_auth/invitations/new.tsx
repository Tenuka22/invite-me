import { OFFERED, PRESETS as PRESET_IDS } from "@invite-me/api/invites/card";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { BackLink } from "@/components/back-link";
import { GuidedStart } from "@/components/guided-start";
import { FlowBar } from "@/components/host-shell";
import { type DesignPick, TemplatePicker } from "@/components/new-invitation-dialog";
import { Button, PageHeader } from "@invite-me/ui/components";

export const Route = createFileRoute("/_auth/invitations/new")({
  validateSearch: z.object({ preset: z.enum(PRESET_IDS).optional(), look: z.record(z.string(), z.string()).optional() }),
  component: NewInvitation,
});

/** A design link (with its design and colours in the search) starts at the questions; a plain visit starts at the list. */
function NewInvitation() {
  const search = Route.useSearch();
  const start: DesignPick = { preset: search.preset ?? OFFERED[0]!, look: search.look ?? {} };
  const [picked, setPicked] = useState<DesignPick>(start);
  const [chosen, setChosen] = useState<DesignPick | null>(search.preset ? start : null);
  if (chosen) {
    return (
      <>
        <PageHeader breadcrumbs={<BackLink to="/invitations" label="Invitations" />} title="New invitation" description="Answer a few questions. You can change every word afterwards." />
        <Button variant="ghost" onClick={() => setChosen(null)}>
          Choose another design
        </Button>
        <GuidedStart preset={chosen.preset} look={chosen.look} />
      </>
    );
  }
  return (
    <>
      <PageHeader
        breadcrumbs={<BackLink to="/invitations" label="Invitations" />}
        title="New invitation"
        description="Pick a design. You can change every word on it afterwards."
      />
      <TemplatePicker value={picked} onChange={setPicked} onUse={setChosen} />
      <FlowBar>
        <Button size="lg" onClick={() => setChosen(picked)}>
          Use this design
        </Button>
      </FlowBar>
    </>
  );
}
