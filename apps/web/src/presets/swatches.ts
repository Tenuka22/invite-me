import type { PresetId } from "@invite-me/api/invites/card";

/** The colours of each look choice, for the swatch dots. Choices without a colour (music) have none. */
export const SWATCHES: Record<PresetId, Record<string, readonly string[]>> = {
  "traditional-golden-caller": { emerald: ["#0e3d30", "#efb63e"], rose: ["#7a1525", "#efb63e"], midnight: ["#16234f", "#efb63e"] },
  dumbara: { madder: ["#1c1512", "#b2212b", "#e5a01c"], indigo: ["#1d2a5e", "#c9452a", "#eaa722"], leaf: ["#1d3d2b", "#a8431d", "#dd9f2a"] },
  sandakada: { ochre: ["#eaa62c", "#8c1c16"], vermilion: ["#b9301f", "#ffd577"], jade: ["#0f5a4c", "#e9b246"] },
  "mal-uyana": {},
  "palace-doors": {
    ivory: ["#fbf6e9", "#7a2331"],
    rose: ["#fdf1ef", "#a14a58"],
    midnight: ["#141b33", "#d6b05a"],
    emerald: ["#0f2b23", "#d6b05a"],
  },
  "beira-dusk": {
    golden: ["#a0432a", "#f9bd5b"],
    dusk: ["#1d3a4e", "#e8794a"],
    moon: ["#142242", "#a3bfcd"],
  },
  "ceylon-block-print": {
    crimson: ["#e8e1d3", "#a50f2b"],
    coral: ["#d86a5e", "#1c2748", "#55764f"],
  },
  "sanni-tiles": {
    teal: ["#0c6b71", "#f6ac1c", "#d93f24"],
    clay: ["#a5412a", "#f5a91f", "#a3203f"],
  },
  "poppy-press": {
    poppy: ["#efe9de", "#d95a14"],
    plum: ["#f4e7e5", "#6b2350"],
    leaf: ["#e8ecdf", "#2e5b3a"],
    ink: ["#e5e8ee", "#2f3b78"],
  },
  "ran-poruwa": {},
  nelum: {},
  "mayura-raathri": {},
  field: {},
  kite: {},
  bloom: {},
  handa: {},
  jambu: {},
  cheers: {
    blush: ["#f7cfd6", "#6a1024"],
    butter: ["#f8e6ad", "#8a2414"],
    mint: ["#d3e6d3", "#17452f"],
    sky: ["#cfe0f1", "#1c2f63"],
  },
  bow: {},
  "little-racer": {},
  "ribbon-cake": {},
  "podi-aliya": {},
  papare: {},
};

/** The field behind a design that has one set of colours, or whose first set would hide the card on its own colour. */
export const FIELD: Partial<Record<PresetId, string>> = {
  dumbara: "#b2212b",
  sandakada: "#8c1c16",
  "mal-uyana": "#55694a",
  "palace-doors": "#cf9f45",
  "ran-poruwa": "#d99a1e",
  nelum: "#d98b96",
  "mayura-raathri": "#1f6b5c",
  field: "#ffb347",
  kite: "#0b3f78",
  bloom: "#c8402a",
  handa: "#0d1c38",
  jambu: "#9c1022",
  bow: "#d9718f",
  "little-racer": "#24365c",
  "ribbon-cake": "#e8246a",
  "podi-aliya": "#2d63d8",
  papare: "#e6386f",
};
