import type { PresetId } from "@invite-me/api/invites/card";

import type { Look } from "@/presets/look";

/**
 * Which design was last looked at, and the colours tried on each. The list opens on that design again
 * on the way back, so the card that glided out of it has a card in front to glide into.
 */
let last: PresetId | null = null;
const looks: Partial<Record<PresetId, Look>> = {};

export const designsMemory = {
  last: () => last,
  looks: () => looks,
  remember(preset: PresetId, look: Look) {
    last = preset;
    looks[preset] = look;
  },
};
