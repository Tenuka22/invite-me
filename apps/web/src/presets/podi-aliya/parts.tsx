import { type SVGProps, useEffect, useRef } from "react";

import type { PartProps } from "../birthday/card";
import { mayPlay } from "../birthday/kit";
import "./aliya.css";

type Place = Pick<SVGProps<SVGSVGElement>, "x" | "y" | "width" | "height">;

/** The age as a thing with some weight to it. A host who keeps it private gets a flower. */
export const AGE = { w: 220, h: 160 };
export function Age({ age, ...place }: Place & { age?: number }) {
  return (
    <svg viewBox="0 0 220 160" className="al-figure" {...place}>
      {age ? (
        <>
          <text x={118} y={150} textAnchor="middle" className="al-digits al-back">{age}</text>
          <text x={110} y={143} textAnchor="middle" className="al-digits">{age}</text>
        </>
      ) : (
        <g transform="translate(110 78)">
          {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cy={-42} rx={25} ry={34} className="al-coral" transform={`rotate(${a})`} />)}
          <circle r={25} className="al-cream" />
        </g>
      )}
    </svg>
  );
}

/** A baby elephant in his perahera cloth, trunk up. The tip of the trunk is at 318, 92. */
function Elephant() {
  return (
    <svg viewBox="0 0 390 330" className="al-figure">
      <path className="al-tail" d="M50 178C26 184 22 208 30 226" />
      <path className="al-dark" d="M22 222L40 222L34 246L24 244ZM98 240H146V318H98ZM206 240H250V318H206Z" />
      <path className="al-blue" d="M40 196C38 128 92 98 156 100C222 100 262 134 262 196V322H208V268C184 276 132 276 112 268V322H56V246C46 232 40 214 40 196Z" />
      <path className="al-cream" d="M60 322A9 9 0 0 1 78 322ZM80 322A9 9 0 0 1 98 322ZM214 322A9 9 0 0 1 232 322ZM236 322A9 9 0 0 1 254 322Z" />
      <path className="al-coral" d="M82 112C120 94 172 94 204 104C210 150 206 194 196 222C186 232 176 222 168 222C160 234 148 234 140 224C130 236 116 234 110 222C102 230 92 228 86 218C76 184 74 146 82 112Z" />
      <path className="al-braid" d="M90 122C126 106 168 106 196 114M92 206C124 216 160 216 190 206" />
      {[[120, 160], [164, 160]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>{[0, 90, 180, 270].map((a) => <path key={a} className="al-yellow" d="M0-3C-9-9-8-18 0-23C8-18 9-9 0-3Z" transform={`rotate(${a})`} />)}<circle r={4} className="al-cream" /></g>)}
      <path className="al-blue" d="M228 84C272 74 314 98 318 142C330 160 344 158 348 142C352 124 344 116 330 112C312 106 306 94 312 84C332 74 372 92 378 134C384 182 344 214 304 200C288 212 262 214 242 204C204 190 192 104 228 84Z" />
      <path className="al-crease" d="M356 104C352 110 350 112 346 114M372 134C364 136 358 136 352 134M366 168C358 166 352 162 348 156M340 192C336 186 334 178 334 170" />
      <path className="al-dark" d="M232 92C186 76 154 116 160 166C166 208 210 220 236 188C252 166 252 108 232 92Z" />
      <path className="al-pink" d="M224 106C194 98 172 124 176 160C180 190 208 198 226 176C238 156 240 116 224 106Z" />
      <path className="al-yellow" d="M262 80C270 74 284 76 288 84C286 96 280 106 274 112C266 104 260 92 262 80Z" />
      <circle cx={275} cy={89} r={4} className="al-coral" />
      <circle cx={286} cy={136} r={7} className="al-ink" />
      <circle cx={288.500} cy={133.500} r={2.200} className="al-cream" />
      <circle cx={276} cy={160} r={11} className="al-cheek" />
      <path className="al-smile" d="M290 178C300 186 312 184 318 176" />
    </svg>
  );
}

export function AliyaAround({ age, live = false, celebrate = false }: PartProps) {
  const root = useRef<HTMLDivElement>(null);
  /** He bobs the number up and catches it on his trunk again. */
  const toss = () => {
    if (!mayPlay(live)) return;
    root.current?.querySelector(".al-age > svg")?.animate([{ transform: "none" }, { transform: "translateY(6%) scale(1.05, 0.93)", offset: 0.14 }, { transform: "translateY(-46%) rotate(-9deg)", offset: 0.48, easing: "cubic-bezier(0.5, 0, 0.8, 0.5)" }, { transform: "translateY(5%) scale(1.06, 0.92)", offset: 0.82 }, { transform: "none" }], { duration: 1050, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" });
    root.current?.querySelector(".al-body > svg")?.animate([{ transform: "none" }, { transform: "scale(1.02, 0.965)", offset: 0.14 }, { transform: "scale(0.99, 1.025)", offset: 0.36 }, { transform: "scale(1.015, 0.975)", offset: 0.82 }, { transform: "none" }], { duration: 1050, easing: "ease-in-out" });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new yes makes him do it
  useEffect(() => {
    if (celebrate) toss();
  }, [celebrate]);
  return (
    <div ref={root} className="al-scene" data-tap={live || undefined} onClick={toss}>
      <i className="al-ground" />
      <div className="al-body"><Elephant /></div>
      <div className="al-age"><Age age={age} /></div>
    </div>
  );
}
