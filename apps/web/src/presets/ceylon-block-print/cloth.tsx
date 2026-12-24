import type { CSSProperties } from "react";

import "./cloth.css";

/** A cut edge is never quite straight: each side of the cloth wanders by a pixel or two. */
const EDGE = (() => {
  const drift = (i: number, k: number) => (Math.sin(i * 1.7 + k) + Math.sin(i * 0.61 + k * 2.3)) * 0.9 + 1.8;
  const steps = Array.from({ length: 17 }, (_, i) => i);
  const at = (i: number) => `${(i / 16) * 100}%`;
  return [
    ...steps.map((i) => `${at(i)} ${(drift(i, 1) * 0.5).toFixed(1)}px`),
    ...steps.map((i) => `calc(100% - ${drift(i, 4).toFixed(1)}px) ${at(i)}`),
    ...steps.map((i) => `${at(16 - i)} calc(100% - ${(drift(i, 7) * 0.4).toFixed(1)}px)`),
    ...steps.map((i) => `${drift(i, 9).toFixed(1)}px ${at(16 - i)}`),
  ].join(",");
})();

/** The length of handloom the invitation is printed on: shadow, cut edge, weave, fold lines and loose warp ends. */
export function Cloth() {
  return (
    <div className="bp-cloth" style={{ "--edge": `polygon(${EDGE})` } as CSSProperties} aria-hidden>
      <i className="bp-cast" />
      <i className="bp-fringe-shade" />
      <i className="bp-fringe" />
      <i className="bp-thick" />
      <i className="bp-weave" />
    </div>
  );
}

/** One impression of the hansa pair: the flat colour first, then the line block over it, never quite in register. */
export function Hansa({ line = true }: { line?: boolean }) {
  return (
    <div className="bp-hansa" data-line={line} aria-hidden>
      <i className="bp-dent" />
      <i className="bp-flat" />
      <i className="bp-line" />
    </div>
  );
}

/** The carved teak block. `still` leaves out the sides nobody sees unless it turns over. */
export function Block({ still = false }: { still?: boolean }) {
  return (
    <>
      <i className="bp-shade bp-shade-far" />
      <i className="bp-shade bp-shade-near" />
      <span className="bp-body">
        <i className="bp-side bp-side-foot" />
        <i className="bp-side bp-side-right" />
        {still ? null : (
          <>
            <i className="bp-side bp-side-head" />
            <i className="bp-side bp-side-left" />
            <i className="bp-face bp-face-back" />
          </>
        )}
        <i className="bp-face bp-face-carved" />
      </span>
    </>
  );
}
