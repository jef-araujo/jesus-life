"use client";

import { useEffect, useRef, useState } from "react";
import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import {
  AttributionControl,
  Map as MlMap,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
  type GeoJSONSource,
  type MapMouseEvent,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { paintCompanyToken, paintStar } from "@/features/sprites";
import { publicPath } from "@/lib/base-path";

if (typeof window !== "undefined") {
  setWorkerUrl(publicPath("/maplibre-gl-worker.mjs"));
}
import { HOLY_LAND_BOUNDS, ISRAEL_VIEW, isOutsideHolyLand, routeBounds, smoothSegment, withDisplayPoints } from "@/lib/geo";
import { placeLabelCollection, regionLabelCollection } from "@/lib/labels";
import { loadParchmentStyle } from "@/lib/map-style";
import type { GospelEvent, Locale } from "@/lib/types";

export type MapCommand =
  | { kind: "event"; id: number; token: number }
  | { kind: "region"; token: number }
  | { kind: "route"; token: number };

type MarkerState = "current" | "done" | "future";

type LifeMapProps = {
  events: GospelEvent[];
  selectedId: number;
  visitedIds: number[];
  onSelect: (id: number) => void;
  command: MapCommand | null;
  /** Fraction of the map covered from the bottom, so the camera keeps the place in view. */
  coverRatio: number;
  loadingLabel: string;
  errorLabel: string;
  locale: Locale;
  egyptLabel: string;
};

function ordered(events: GospelEvent[]): GospelEvent[] {
  return [...events].sort((a, b) => a.id - b.id);
}

function markerState(id: number, selectedId: number, visited: ReadonlySet<number>): MarkerState {
  if (id === selectedId) return "current";
  if (visited.has(id)) return "done";
  return "future";
}

function markersForZoom(events: GospelEvent[], zoom: number, selectedId: number): GospelEvent[] {
  if (zoom >= 8.8) return events;
  const groups = new Map<string, GospelEvent[]>();
  for (const event of events) {
    const key = `${event.lat.toFixed(2)},${event.lng.toFixed(2)}`;
    const group = groups.get(key);
    if (group) group.push(event);
    else groups.set(key, [event]);
  }
  const kept: GospelEvent[] = [];
  for (const group of groups.values()) {
    kept.push(group.find((event) => event.id === selectedId) ?? group[0]);
  }
  if (!kept.some((event) => event.id === selectedId)) {
    const selected = events.find((event) => event.id === selectedId);
    if (selected) kept.push(selected);
  }
  return kept.sort((a, b) => a.id - b.id);
}

function eventCollection(
  events: GospelEvent[],
  selectedId: number,
  visited: ReadonlySet<number>,
  zoom: number,
): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: withDisplayPoints(markersForZoom(events, zoom, selectedId), zoom).map((event) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [event.displayLng, event.displayLat],
      },
      properties: {
        id: event.id,
        n: event.id,
        state: markerState(event.id, selectedId, visited),
      },
    })),
  };
}

function routeCollection(events: GospelEvent[], selectedId: number): FeatureCollection<LineString> {
  const list = ordered(events);
  const points = list.map((event) => [event.lng, event.lat] as [number, number]);
  return {
    type: "FeatureCollection",
    features: list.slice(0, -1).map((event, index) => {
      const next = list[index + 1];
      const prev = points[Math.max(0, index - 1)];
      const a = points[index];
      const b = points[index + 1];
      const after = points[Math.min(points.length - 1, index + 2)];
      const coordinates = smoothSegment(prev, a, b, after);
      return {
        type: "Feature" as const,
        geometry: { type: "LineString" as const, coordinates },
        properties: { lit: next.id <= selectedId ? 1 : 0 },
      };
    }),
  };
}

function pointFeature(lng: number, lat: number): Feature<Point> {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [lng, lat] },
    properties: {},
  };
}

function routePath(events: GospelEvent[], fromId: number, toId: number): [number, number][] {
  const list = ordered(events);
  const from = list.findIndex((event) => event.id === fromId);
  const to = list.findIndex((event) => event.id === toId);
  if (from < 0 || to < 0) return [];
  const slice = from <= to ? list.slice(from, to + 1) : list.slice(to, from + 1).reverse();
  return slice.map((event) => [event.lng, event.lat]);
}

function motionDuration(): number {
  if (typeof window === "undefined") return 1200;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300;
}

export function LifeMap({
  events,
  selectedId,
  visitedIds,
  onSelect,
  command,
  coverRatio,
  loadingLabel,
  errorLabel,
  locale,
  egyptLabel,
}: LifeMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const readyRef = useRef(false);
  const eventsRef = useRef(events);
  const selectedRef = useRef(selectedId);
  const visitedRef = useRef(visitedIds);
  const onSelectRef = useRef(onSelect);
  const commandToken = useRef(0);
  const coverRatioRef = useRef(coverRatio);
  const tokenFrom = useRef<number | null>(null);
  const tokenFrame = useRef<number | null>(null);
  coverRatioRef.current = coverRatio;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [egyptOffscreen, setEgyptOffscreen] = useState(true);
  const localeRef = useRef(locale);
  localeRef.current = locale;

  eventsRef.current = events;
  selectedRef.current = selectedId;
  visitedRef.current = visitedIds;
  onSelectRef.current = onSelect;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;
    let map: MlMap | null = null;
    let cancelled = false;
    const observer = new ResizeObserver(() => map?.resize());
    observer.observe(container);

    loadParchmentStyle()
      .then((style) => {
        if (cancelled || !container.isConnected) return;
        try {
          map = new MlMap({
            container,
            style,
            center: ISRAEL_VIEW.center,
            zoom: ISRAEL_VIEW.zoom,
            minZoom: 5,
            maxZoom: 17,
            maxPitch: 0,
            keyboard: false,
            attributionControl: false,
            fadeDuration: 0,
            canvasContextAttributes: { antialias: false, preserveDrawingBuffer: true },
          });
        } catch (error) {
          console.error(error);
          if (!cancelled) setStatus("error");
          return;
        }
        map.addControl(new NavigationControl({ showCompass: false, visualizePitch: false }), "top-left");
        map.addControl(new ScaleControl({ maxWidth: 110, unit: "metric" }), "top-left");
        map.addControl(new AttributionControl({ compact: true }), "top-right");
        mapRef.current = map;

        map.on("load", () => {
          if (!map || cancelled) return;
          try {
          const active = map;
          const visited = new Set(visitedRef.current);
          if (!active.hasImage("journey-token")) active.addImage("journey-token", paintCompanyToken(), { pixelRatio: 2 });
          if (!active.hasImage("journey-star")) active.addImage("journey-star", paintStar(), { pixelRatio: 2 });
          active.addSource("route", { type: "geojson", data: routeCollection(eventsRef.current, selectedRef.current) });
          active.addSource("events", {
            type: "geojson",
            data: eventCollection(eventsRef.current, selectedRef.current, visited, active.getZoom()),
          });
          active.addSource("places", {
            type: "geojson",
            data: placeLabelCollection(eventsRef.current, localeRef.current),
          });
          active.addSource("regions", {
            type: "geojson",
            data: regionLabelCollection(localeRef.current),
          });
          const currentEvent = eventsRef.current.find((event) => event.id === selectedRef.current);
          active.addSource("token", {
            type: "geojson",
            data: pointFeature(currentEvent?.lng ?? ISRAEL_VIEW.center[0], currentEvent?.lat ?? ISRAEL_VIEW.center[1]),
          });
          active.addLayer({
            id: "route-casing",
            type: "line",
            source: "route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": "#f0d48a",
              "line-width": 7,
              "line-opacity": ["case", ["==", ["get", "lit"], 1], 0.55, 0.12],
            },
          });
          active.addLayer({
            id: "route-line",
            type: "line",
            source: "route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": ["case", ["==", ["get", "lit"], 1], "#e6c36a", "#b9a37a"],
              "line-width": 2.4,
              "line-opacity": ["case", ["==", ["get", "lit"], 1], 1, 0.28],
            },
          });
          active.addLayer({
            id: "region-label",
            type: "symbol",
            source: "regions",
            layout: {
              "text-field": ["get", "name"],
              "text-font": ["Noto Sans Bold"],
              "text-size": ["match", ["get", "kind"], "water", 12, 15],
              "text-letter-spacing": 0.18,
              "text-transform": "uppercase",
              "text-allow-overlap": true,
            },
            paint: {
              "text-color": ["match", ["get", "kind"], "water", "#2f4c5c", "#4a3424"],
              "text-halo-color": "#f4e7cc",
              "text-halo-width": 1.4,
            },
          });
          active.addLayer({
            id: "place-label",
            type: "symbol",
            source: "places",
            layout: {
              "text-field": ["get", "name"],
              "text-font": ["Noto Sans Bold"],
              "text-size": 12,
              "text-letter-spacing": 0.08,
              "text-transform": "uppercase",
              "text-offset": [0, 1.15],
              "text-anchor": "top",
              "text-optional": true,
              "text-padding": 2,
            },
            paint: {
              "text-color": "#3a2a1c",
              "text-halo-color": "#f6edd8",
              "text-halo-width": 1.2,
            },
          });
          active.addLayer({
            id: "event-halo",
            type: "circle",
            source: "events",
            filter: ["==", ["get", "state"], "current"],
            paint: {
              "circle-color": "#e6c36a",
              "circle-radius": 18,
              "circle-opacity": 0.4,
              "circle-blur": 0.5,
            },
          });
          active.addLayer({
            id: "event-circle",
            type: "circle",
            source: "events",
            paint: {
              "circle-color": ["match", ["get", "state"], "current", "#c9962e", "done", "#f4e4c4", "future", "#efe4d2", "#f4e4c4"],
              "circle-radius": ["match", ["get", "state"], "current", 13, "done", 11, "future", 10, 11],
              "circle-opacity": ["match", ["get", "state"], "future", 0.78, 1],
              "circle-stroke-width": 1.6,
              "circle-stroke-color": "#6b4a22",
            },
          });
          active.addLayer({
            id: "event-number",
            type: "symbol",
            source: "events",
            layout: {
              "text-field": ["to-string", ["get", "n"]],
              "text-font": ["Noto Sans Bold"],
              "text-size": 11,
              "text-allow-overlap": true,
            },
            paint: {
              "text-color": ["match", ["get", "state"], "current", "#fff8e8", "done", "#3a2a18", "future", "#6d5c48", "#3a2a18"],
            },
          });
          active.addLayer({
            id: "event-star",
            type: "symbol",
            source: "events",
            filter: ["==", ["get", "state"], "done"],
            layout: {
              "icon-image": "journey-star",
              "icon-size": 0.72,
              "icon-offset": [0, -22],
              "icon-allow-overlap": true,
            },
          });
          map.addLayer({
            id: "journey-token",
            type: "symbol",
            source: "token",
            layout: {
              "icon-image": "journey-token",
              "icon-size": 0.55,
              "icon-allow-overlap": true,
              "icon-ignore-placement": true,
            },
          });

          const pointer = (layer: string) => {
            active.on("mouseenter", layer, () => {
              active.getCanvas().style.cursor = "pointer";
            });
            active.on("mouseleave", layer, () => {
              active.getCanvas().style.cursor = "";
            });
          };
          pointer("event-circle");
          pointer("event-number");

          const choose = (event: MapMouseEvent) => {
            const features = active.queryRenderedFeatures(event.point, { layers: ["event-circle", "event-number"] });
            const ids = [...new Set(features.map((feature) => Number(feature.properties?.id)).filter((id) => Number.isFinite(id)))];
            if (ids.length > 1) {
              active.easeTo({
                center: [event.lngLat.lng, event.lngLat.lat],
                zoom: Math.min(active.getZoom() + 1.7, 13),
                duration: motionDuration(),
              });
              return;
            }
            if (ids.length === 1) onSelectRef.current(ids[0]);
          };
          active.on("click", "event-circle", choose);
          active.on("click", "event-number", choose);
          const refreshEgypt = () => {
            const egypt = eventsRef.current.find((item) => isOutsideHolyLand(item.lat, item.lng));
            if (!egypt) {
              setEgyptOffscreen(false);
              return;
            }
            const point = active.project([egypt.lng, egypt.lat]);
            const canvas = active.getCanvas();
            const inside = point.x > 24 && point.y > 24 && point.x < canvas.width && point.y < canvas.height;
            setEgyptOffscreen(!inside);
          };
          active.on("moveend", () => {
            const source = active.getSource("events") as GeoJSONSource | undefined;
            source?.setData(eventCollection(eventsRef.current, selectedRef.current, new Set(visitedRef.current), active.getZoom()));
            refreshEgypt();
          });
          active.fitBounds(HOLY_LAND_BOUNDS, { padding: { top: 78, bottom: 36, left: 36, right: 28 }, duration: 0 });
          refreshEgypt();

          readyRef.current = true;
          setStatus("ready");
          } catch (error) {
            console.error(error);
            if (!cancelled) setStatus("error");
          }
        });
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      observer.disconnect();
      if (tokenFrame.current !== null) cancelAnimationFrame(tokenFrame.current);
      map?.remove();
      mapRef.current = null;
      readyRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const source = map.getSource("events") as GeoJSONSource | undefined;
    const route = map.getSource("route") as GeoJSONSource | undefined;
    if (!source || !route) return;
    source.setData(eventCollection(events, selectedId, new Set(visitedIds), map.getZoom()));
    route.setData(routeCollection(events, selectedId));
    const places = map.getSource("places") as GeoJSONSource | undefined;
    places?.setData(placeLabelCollection(events, locale));
    const regions = map.getSource("regions") as GeoJSONSource | undefined;
    regions?.setData(regionLabelCollection(locale));
  }, [events, selectedId, visitedIds, status, locale]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const source = map.getSource("token") as GeoJSONSource | undefined;
    const target = events.find((event) => event.id === selectedId);
    if (!source || !target) return;
    const fromId = tokenFrom.current;
    tokenFrom.current = selectedId;
    const place = (lng: number, lat: number) => source.setData(pointFeature(lng, lat));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (fromId == null || fromId === selectedId || reduced) {
      place(target.lng, target.lat);
      return;
    }
    const path = routePath(events, fromId, selectedId);
    if (path.length < 2) {
      place(target.lng, target.lat);
      return;
    }
    let distance = 0;
    for (let index = 1; index < path.length; index += 1) {
      distance += Math.hypot(path[index][0] - path[index - 1][0], path[index][1] - path[index - 1][1]);
    }
    const duration = Math.min(2400, 600 + distance * 700);
    if (tokenFrame.current !== null) cancelAnimationFrame(tokenFrame.current);
    const lengths = [0];
    for (let index = 1; index < path.length; index += 1) {
      const dx = path[index][0] - path[index - 1][0];
      const dy = path[index][1] - path[index - 1][1];
      lengths.push(lengths[index - 1] + Math.hypot(dx, dy));
    }
    const total = lengths[lengths.length - 1] || 1;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
      const along = eased * total;
      let index = 1;
      while (index < lengths.length - 1 && lengths[index] < along) index += 1;
      const span = lengths[index] - lengths[index - 1] || 1;
      const local = (along - lengths[index - 1]) / span;
      const lng = path[index - 1][0] + (path[index][0] - path[index - 1][0]) * local;
      const lat = path[index - 1][1] + (path[index][1] - path[index - 1][1]) * local;
      place(lng, lat);
      if (t < 1) tokenFrame.current = requestAnimationFrame(step);
    };
    tokenFrame.current = requestAnimationFrame(step);
    return () => {
      if (tokenFrame.current !== null) cancelAnimationFrame(tokenFrame.current);
    };
  }, [events, selectedId, status]);

  useEffect(() => {
    if (!command || command.token === commandToken.current) return;
    const map = mapRef.current;
    if (!map) return;
    const run = () => {
      if (command.token === commandToken.current) return;
      commandToken.current = command.token;
      const duration = motionDuration();
      const height = map.getContainer().clientHeight;
      const bottom = Math.round(height * coverRatioRef.current);
      const padding = { top: 28, bottom: Math.max(28, bottom), left: 28, right: 28 };
      if (command.kind === "region" || command.kind === "route") {
        map.fitBounds(command.kind === "region" ? HOLY_LAND_BOUNDS : routeBounds(eventsRef.current), {
          padding,
          duration,
          maxZoom: 8.4,
        });
        return;
      }
      const event = eventsRef.current.find((item) => item.id === command.id);
      if (!event) return;
      const zoom = isOutsideHolyLand(event.lat, event.lng) ? 6.4 : 10.6;
      map.flyTo({ center: [event.lng, event.lat], zoom, duration, padding });
    };
    if (readyRef.current) run();
    else map.once("load", run);
  }, [command]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStatus((current) => (current === "loading" ? "error" : current));
    }, 15000);
    return () => window.clearTimeout(timer);
  }, []);

  const egyptEvent = events.find((event) => isOutsideHolyLand(event.lat, event.lng));

  return (
    <div className="map-frame absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />
      {egyptOffscreen && egyptEvent ? (
        <button type="button" className="egypt-callout" onClick={() => onSelect(egyptEvent.id)}>
          {egyptLabel}
        </button>
      ) : null}
      {status !== "ready" ? (
        <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center px-4">
          <p className="max-w-sm bg-card/95 px-3 py-2 text-center text-sm text-muted-foreground shadow-sm">
            {status === "error" ? errorLabel : loadingLabel}
          </p>
        </div>
      ) : null}
    </div>
  );
}
