import { Avatar, AvatarGroup, PALETTES } from "@winkfold/avatars";

/**
 * Winkfold doodle avatars in the app's warm palette. The same name always gets the same face.
 * For people who are not guests (the signed-in host, illustrative crowds); guests keep their
 * age figures, which say who they are.
 */
const COLORS = PALETTES.editorial;

export function PersonAvatar({ name, src, size = 48, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  return <Avatar name={name} src={src ?? undefined} variant="doodles" colors={COLORS} shape="circle" size={size} interactive className={className} />;
}

/** A small decorative crowd: overlapping faces for the names given. */
export function PeopleGroup({ names, size = 40, max = 5 }: { names: string[]; size?: number; max?: number }) {
  return (
    <span aria-hidden className="inline-flex">
      <AvatarGroup names={names} variant="doodles" colors={COLORS} shape="circle" size={size} max={max} motion="hover" />
    </span>
  );
}
