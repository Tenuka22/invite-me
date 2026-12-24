import { Avatar, AvatarGroup } from "@winkfold/avatars";

/**
 * Winkfold doodle faces in the betel-tray palette, for the signed-in host and for groups of people.
 * In lists, guests keep their age figures, which say who they are.
 */
const COLORS = ["#cfe08a", "#8fbf6a", "#e3a21a", "#ea9a7c", "#f3d3a8", "#a9cbb8"];

/** The pack also has crying and angry faces; a wedding list only gets the happy ones. */
const HAPPY = [
  "doodles/winking",
  "doodles/beaming",
  "doodles/heart-eyes",
  "doodles/blissful",
  "doodles/starry-grin",
  "doodles/sunglasses",
  "doodles/sparkling",
  "doodles/tongue-out",
  "doodles/smirking",
] as const;

/** Where a name starts in the happy list. The same name always gets the same face. */
function faceIndex(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return hash % HAPPY.length;
}

export function PersonAvatar({ name, src, size = 48, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  return <Avatar name={name} src={src ?? undefined} avatar={HAPPY[faceIndex(name)]} colors={COLORS} shape="circle" size={size} interactive className={className} />;
}

/** A small decorative crowd: overlapping faces for the names given, no two alike until the faces run out. */
export function PeopleGroup({ names, size = 40, max = 5 }: { names: string[]; size?: number; max?: number }) {
  const used = new Set<number>();
  const people = names.map((name) => {
    let face = faceIndex(name);
    if (used.size === HAPPY.length) used.clear();
    while (used.has(face)) face = (face + 1) % HAPPY.length;
    used.add(face);
    return { name, avatar: HAPPY[face] };
  });
  return (
    <span aria-hidden className="inline-flex">
      <AvatarGroup names={people} colors={COLORS} shape="circle" size={size} max={max} motion="hover" interactive />
    </span>
  );
}
