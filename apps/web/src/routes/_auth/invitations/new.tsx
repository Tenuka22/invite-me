import { PRESETS as PRESET_IDS, type PresetId } from "@invite-me/api/invites/card";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { BackLink } from "@/components/back-link";
import { FlowBar } from "@/components/host-shell";
import { useCreateInvitation } from "@/components/invitation-tile";
import { TemplatePicker } from "@/components/new-invitation-dialog";
import { Button, PageHeader } from "@invite-me/ui/components";

export const Route = createFileRoute("/_auth/invitations/new")({
  validateSearch: z.object({ preset: z.enum(PRESET_IDS).optional(), look: z.record(z.string(), z.string()).optional() }),
  component: NewInvitation,
});

function NewInvitation() {
  const search = Route.useSearch();
  const [picked, setPicked] = useState<PresetId>(search.preset ?? PRESET_IDS[0]);
  const create = useCreateInvitation();
  // A look picked in the gallery belongs to that design only.
  const use = (id: PresetId) => {
    // A second Enter while the first is on its way must not make a second invitation.
    if (!create.isPending) create.mutate({ preset: id, look: id === search.preset ? search.look : undefined });
  };
  return (
    <>
      <PageHeader
        breadcrumbs={<BackLink to="/invitations" label="Invitations" />}
        title="New invitation"
        description="Pick a design. You can change every word on it afterwards."
      />
      <TemplatePicker value={picked} onChange={setPicked} onUse={use} />
      <FlowBar>
        <Button size="lg" loading={create.isPending} onClick={() => use(picked)}>
          Use this design
        </Button>
      </FlowBar>
    </>
  );
}
