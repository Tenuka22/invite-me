import { type ComponentType, useEffect, useState } from "react";

import { useCopy } from "./copy";

type MapProps = { lat: number; lng: number; label: string; zoomIn: string; zoomOut: string };

/** Leaflet touches `window` at import, so the map module loads after mount, never during SSR. */
export function VenueMap(props: Omit<MapProps, "zoomIn" | "zoomOut">) {
  const { locale, c } = useCopy();
  const [Map, setMap] = useState<ComponentType<MapProps> | null>(null);
  useEffect(() => {
    let alive = true;
    void import("./venue-map-leaflet").then((m) => {
      if (alive) setMap(() => m.default);
    });
    return () => {
      alive = false;
    };
  }, []);
  return (
    <div className="stage-map" role="img" aria-label={c.mapOf(props.label)}>
      {Map ? <Map key={locale} {...props} zoomIn={c.zoomIn} zoomOut={c.zoomOut} /> : null}
    </div>
  );
}
