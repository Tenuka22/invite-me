import type { PartyView } from "@invite-me/api/invites/store";
import { Button, Dialog, DialogContent } from "@invite-me/ui/components";
import { Copy, Download } from "lucide-react";
import { useMemo } from "react";
import { encode } from "uqr";

import { guestLink } from "@/components/guest-share";

/** Quiet space around the code, in modules. Scanners need four. */
const MARGIN = 4;

function qrOf(link: string) {
  const { data, size } = encode(link, { border: MARGIN });
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return { path, size };
}

/** Saves the code as a picture big enough to print. */
function savePicture(party: PartyView, { path, size }: ReturnType<typeof qrOf>) {
  const scale = Math.ceil(1024 / size);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * scale;
  const paint = canvas.getContext("2d")!;
  paint.fillStyle = "#fff";
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.scale(scale, scale);
  paint.fillStyle = "#000";
  paint.fill(new Path2D(path));
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `${party.displayName.replace(/[\\/:*?"<>|]/g, " ").trim()} QR code.png`;
  a.click();
}

/** A guest's private link, as text and as a code to scan. */
export function GuestLinkDialog({ party, onClose, onCopy }: { party: PartyView | null; onClose: () => void; onCopy: (party: PartyView) => void }) {
  return (
    <Dialog open={party !== null} onOpenChange={(open) => !open && onClose()}>
      {party ? <LinkContent party={party} onCopy={onCopy} /> : null}
    </Dialog>
  );
}

function LinkContent({ party, onCopy }: { party: PartyView; onCopy: (party: PartyView) => void }) {
  const link = guestLink(party);
  const code = useMemo(() => qrOf(link), [link]);
  return (
    <DialogContent
      title="Guest link"
      description={`Only for ${party.displayName}. Scan the code with a phone camera to open it.`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" icon={<Download className="size-5" aria-hidden />} onClick={() => savePicture(party, code)}>
            Save QR code
          </Button>
          <Button icon={<Copy className="size-5" aria-hidden />} onClick={() => onCopy(party)}>
            Copy link
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        {/* Always black on white, in dark mode too, or cameras can't read it. */}
        <svg role="img" aria-label={`QR code for ${party.displayName}'s link`} viewBox={`0 0 ${code.size} ${code.size}`} shapeRendering="crispEdges" className="mx-auto w-full max-w-64 rounded-md border border-border bg-white">
          <path d={code.path} fill="#000" />
        </svg>
        <p className="break-all rounded-md bg-sunken px-4 py-3 text-label text-text-muted">{link}</p>
      </div>
    </DialogContent>
  );
}
