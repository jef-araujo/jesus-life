"use client";

import { useEffect, useRef, useState } from "react";
import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import {
  Map,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
  type GeoJSONSource,
  type PaddingOptions,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { BoardFrame } from "@/components/board-frame";
import { paintBoat, paintNumberedToken, paintPilgrimFrame, paintTree, paintVillage } from "@/features/sprites";
import { boatCollection, townCollection, treeCollection } from "@/lib/board-art";
import { boardLabelCollection, shortPlace, type RegionNames } from "@/lib/board-labels";
import { publicPath } from "@/lib/base-path";

if (typeof window !== "undefined") {
  setWorkerUrl(publicPath("/maplibre-gl-worker.mjs"));
}
import { ISRAEL_VIEW, isOffBoard, journeyBounds, journeyCoordinates, shoreLeg } from "@/lib/geo";
import { useI18n } from "@/lib/i18n";
import { loadParchmentStyle } from "@/lib/map-style";
import type { GospelEvent } from "@/lib/types";

export type MapCommand =
  | { kind: "event"; id: number; token: number }
  | { kind: "look"; id: number; token: number }
  | { kind: "region"; token: number }
  | { kind: "route"; token: number };

type MarkerState = "current" | "focus" | "done" | "future";

type LifeMapProps = {
  events: GospelEvent[];
  selectedId: number;
  focusId: number | null;
  visitedIds: number[];
  onSelect: (id: number) => void;
  command: MapCommand | null;
  /** Fraction of the map covered from the bottom, so the camera keeps the place in view. */
  coverRatio: number;
  loadingLabel: string;
  errorLabel: string;
};

function ordered(events: GospelEvent[]): GospelEvent[] {
  return [...events].sort((a, b) => a.id - b.id);
}

function markerState(
  id: number,
  selectedId: number,
  focusId: number | null,
  visited: ReadonlySet<number>,
): MarkerState {
  if (id === selectedId) return "current";
  if (id === focusId) return "focus";
  if (visited.has(id)) return "done";
  return "future";
}

function fanOffsets(events: GospelEvent[]): globalThis.Map<number, [number, number]> {
  const cell = 0.02;
  const groups = new globalThis.Map<string, GospelEvent[]>();
  for (const event of events) {
    const key = `${Math.round(event.lat / cell)}:${Math.round(event.lng / cell)}`;
    const group = groups.get(key);
    if (group) group.push(event);
    else groups.set(key, [event]);
  }
  const offsets = new globalThis.Map<number, [number, number]>();
  for (const group of groups.values()) {
    const orderedGroup = [...group].sort((a, b) => a.id - b.id);
    const count = orderedGroup.length;
    const radius = count <= 1 ? 0 : Math.max(26, (count * 48) / (2 * Math.PI));
    orderedGroup.forEach((event, index) => {
      const angle = (2 * Math.PI * index) / count - Math.PI / 2;
      offsets.set(event.id, [Math.cos(angle) * radius, Math.sin(angle) * radius]);
    });
  }
  return offsets;
}

function eventCollection(
  events: GospelEvent[],
  selectedId: number,
  focusId: number | null,
  visited: ReadonlySet<number>,
): FeatureCollection<Point> {
  const fans = fanOffsets(events);
  return {
    type: "FeatureCollection",
    features: events.map((event) => {
      const [dx, dy] = fans.get(event.id) ?? [0, 0];
      return {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [event.lng, event.lat],
        },
        properties: {
          id: event.id,
          n: event.id,
          state: markerState(event.id, selectedId, focusId, visited),
          iconOff: [dx, dy],
        },
      };
    }),
  };
}

function routeCollection(events: GospelEvent[], selectedId: number): FeatureCollection<LineString> {
  const list = ordered(events);
  return {
    type: "FeatureCollection",
    features: list.slice(0, -1).flatMap((event, index) => {
      const next = list[index + 1];
      if (!next) return [];
      return [
        {
          type: "Feature" as const,
          geometry: {
            type: "LineString" as const,
            coordinates: shoreLeg([event.lng, event.lat], [next.lng, next.lat]),
          },
          properties: { lit: next.id <= selectedId ? 1 : 0 },
        },
      ];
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
  return journeyCoordinates(events, fromId, toId);
}

function motionDuration(): number {
  if (typeof window === "undefined") return 1200;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300;
}

function viewPadding(map: Map, coverRatio: number): PaddingOptions {
  const height = map.getContainer().clientHeight;
  const narrow = map.getContainer().clientWidth < 768;
  const edge = narrow ? 70 : 72;
  const bottom = Math.round(height * coverRatio);
  return { top: edge, bottom: Math.max(edge, bottom + 8), left: edge, right: edge };
}

function focusZoom(map: Map, event: GospelEvent): number {
  if (isOffBoard(event)) return 8.4;
  return Math.max(12.6, Math.min(map.getZoom(), 13.2));
}

export function LifeMap({
  events,
  selectedId,
  focusId,
  visitedIds,
  onSelect,
  command,
  coverRatio,
  loadingLabel,
  errorLabel,
}: LifeMapProps) {
  const { locale, t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const readyRef = useRef(false);
  const eventsRef = useRef(events);
  const selectedRef = useRef(selectedId);
  const focusRef = useRef(focusId);
  const visitedRef = useRef(visitedIds);
  const onSelectRef = useRef(onSelect);
  const namesRef = useRef<RegionNames>(t.regions);
  const commandToken = useRef(0);
  const commandRef = useRef(command);
  commandRef.current = command;
  const coverRatioRef = useRef(coverRatio);
  const tokenFrom = useRef<number | null>(null);
  const tokenFrame = useRef<number | null>(null);
  const walkUntil = useRef(0);
  coverRatioRef.current = coverRatio;
  namesRef.current = t.regions;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  eventsRef.current = events;
  selectedRef.current = selectedId;
  focusRef.current = focusId;
  visitedRef.current = visitedIds;
  onSelectRef.current = onSelect;

  const egypt = events.find((event) => isOffBoard(event));

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;
    let map: Map | null = null;
    let cancelled = false;
    const observer = new ResizeObserver(() => map?.resize());
    observer.observe(container);

    loadParchmentStyle()
      .then((style) => {
        if (cancelled || !container.isConnected) return;
        map = new Map({
          container,
          style,
          center: ISRAEL_VIEW.center,
          zoom: ISRAEL_VIEW.zoom,
          minZoom: 6,
          maxZoom: 16,
          maxPitch: 0,
          keyboard: false,
          attributionControl: false,
          fadeDuration: 0,
        });
        const narrowMap = container.clientWidth < 768;
        map.addControl(new NavigationControl({ showCompass: false, visualizePitch: false }), "top-left");
        map.addControl(new ScaleControl({ maxWidth: narrowMap ? 72 : 90, unit: "metric" }), "top-left");
        mapRef.current = map;

        map.on("load", () => {
          if (!map || cancelled) return;
          const active = map;
          const visited = new Set(visitedRef.current);
          for (let frame = 0; frame < 4; frame += 1) {
            active.addImage(`pilgrim-${frame}`, paintPilgrimFrame(frame), { pixelRatio: 2 });
          }
          for (const event of eventsRef.current) {
            active.addImage(`space-${event.id}`, paintNumberedToken(event.id, "plain"), { pixelRatio: 2 });
            active.addImage(`space-now-${event.id}`, paintNumberedToken(event.id, "current"), { pixelRatio: 2 });
          }
          active.addImage("board-village", paintVillage(), { pixelRatio: 2 });
          active.addImage("board-tree", paintTree(), { pixelRatio: 2 });
          active.addImage("board-boat", paintBoat(), { pixelRatio: 2 });
          active.addSource("route", { type: "geojson", data: routeCollection(eventsRef.current, selectedRef.current) });
          active.addSource("events", {
            type: "geojson",
            data: eventCollection(eventsRef.current, selectedRef.current, focusRef.current, visited),
          });
          active.addSource("board-towns", { type: "geojson", data: townCollection(eventsRef.current) });
          active.addSource("board-trees", { type: "geojson", data: treeCollection(eventsRef.current) });
          active.addSource("board-boats", { type: "geojson", data: boatCollection() });
          active.addSource("board-labels", {
            type: "geojson",
            data: boardLabelCollection(eventsRef.current, namesRef.current),
          });
          const currentEvent = eventsRef.current.find((event) => event.id === selectedRef.current);
          active.addSource("token", {
            type: "geojson",
            data: pointFeature(currentEvent?.lng ?? ISRAEL_VIEW.center[0], currentEvent?.lat ?? ISRAEL_VIEW.center[1]),
          });
          active.addLayer({
            id: "board-trees",
            type: "symbol",
            source: "board-trees",
            layout: {
              "icon-image": "board-tree",
              "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 0.45, 11, 0.7, 13, 0.85],
              "icon-allow-overlap": true,
            },
          });
          active.addLayer({
            id: "board-boats",
            type: "symbol",
            source: "board-boats",
            layout: {
              "icon-image": "board-boat",
              "icon-size": ["interpolate", ["linear"], ["zoom"], 7, 0.55, 12, 0.9],
              "icon-rotate": ["get", "turn"],
              "icon-allow-overlap": true,
            },
          });
          active.addLayer({
            id: "board-towns",
            type: "symbol",
            source: "board-towns",
            layout: {
              "icon-image": "board-village",
              "icon-size": ["interpolate", ["linear"], ["zoom"], 6.5, 0.72, 11, 1.05, 13, 1.2],
              "icon-anchor": "bottom",
              "icon-offset": ["case", ["==", ["get", "shore"], 1], ["literal", [-52, -8]], ["literal", [0, -20]]],
              "icon-allow-overlap": true,
            },
          });
          active.addLayer({
            id: "route-line",
            type: "line",
            source: "route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": ["case", ["==", ["get", "lit"], 1], "#b8894a", "#e4d2ae"],
              "line-width": 5,
              "line-opacity": ["case", ["==", ["get", "lit"], 1], 0.95, 0.8],
              "line-dasharray": [0.18, 1.05],
            },
          });
          active.addLayer({
            id: "board-region-label",
            type: "symbol",
            source: "board-labels",
            filter: ["==", ["get", "kind"], "region"],
            layout: {
              "text-field": ["get", "text"],
              "text-font": ["Noto Sans Bold"],
              "text-size": 15,
              "text-letter-spacing": 0.14,
              "text-transform": "uppercase",
              "text-max-width": 8,
              "text-allow-overlap": true,
            },
            paint: {
              "text-color": "#5a3b24",
              "text-halo-color": "#f4e6c6",
              "text-halo-width": 1.6,
            },
          });
          active.addLayer({
            id: "board-water-label",
            type: "symbol",
            source: "board-labels",
            filter: ["==", ["get", "kind"], "water"],
            layout: {
              "text-field": ["get", "text"],
              "text-font": ["Noto Sans Italic"],
              "text-size": 13,
              "text-letter-spacing": 0.04,
              "text-anchor": "left",
              "text-offset": [1.3, 0.85],
              "text-max-width": 7,
              "text-allow-overlap": true,
            },
            paint: {
              "text-color": "#1c3c4e",
              "text-halo-color": "#e7f0e4",
              "text-halo-width": 1.5,
            },
          });
          active.addLayer({
            id: "board-place-label",
            type: "symbol",
            source: "board-labels",
            minzoom: 8.6,
            filter: ["==", ["get", "kind"], "place"],
            layout: {
              "text-field": ["get", "short"],
              "text-font": ["Noto Sans Regular"],
              "text-size": 12,
              "text-offset": [0, 0.9],
              "text-anchor": "top",
              "text-max-width": 8,
              "text-padding": 2,
            },
            paint: {
              "text-color": "#3a2a1c",
              "text-halo-color": "#f6edd8",
              "text-halo-width": 1.3,
            },
          });
          active.addLayer({
            id: "board-detail-label",
            type: "symbol",
            source: "board-labels",
            minzoom: 13.4,
            filter: ["==", ["get", "kind"], "detail"],
            layout: {
              "text-field": ["get", "full"],
              "text-font": ["Noto Sans Regular"],
              "text-size": 11,
              "text-offset": [0, 1.5],
              "text-anchor": "top",
              "text-max-width": 10,
              "text-padding": 4,
            },
            paint: {
              "text-color": "#3a2a1c",
              "text-halo-color": "#f6edd8",
              "text-halo-width": 1.2,
            },
          });
          active.addLayer({
            id: "event-space",
            type: "symbol",
            source: "events",
            layout: {
              "icon-image": [
                "concat",
                ["case", ["match", ["get", "state"], ["current", "focus"], true, false], "space-now-", "space-"],
                ["to-string", ["get", "n"]],
              ],
              "icon-size": ["match", ["get", "state"], "current", 1.12, "focus", 1.12, 1],
              "icon-offset": ["get", "iconOff"],
              "icon-allow-overlap": true,
              "icon-ignore-placement": true,
            },
          });
          active.addLayer({
            id: "journey-token",
            type: "symbol",
            source: "token",
            layout: {
              "icon-image": "pilgrim-0",
              "icon-size": ["interpolate", ["linear"], ["zoom"], 6.5, 0.72, 10, 0.86, 13, 0.95],
              "icon-anchor": "bottom",
              "icon-offset": [16, 2],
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
          pointer("event-space");

          active.on("click", "event-space", (event) => {
            const id = Number(event.features?.[0]?.properties?.id);
            if (Number.isFinite(id)) onSelectRef.current(id);
          });

          active.resize();
          active.fitBounds(journeyBounds(eventsRef.current), {
            padding: viewPadding(active, coverRatioRef.current),
            duration: 0,
            maxZoom: 9.2,
          });
          readyRef.current = true;
          const pending = commandRef.current;
          if (pending && pending.token !== commandToken.current && (pending.kind === "event" || pending.kind === "look")) {
            commandToken.current = pending.token;
            const event = eventsRef.current.find((item) => item.id === pending.id);
            if (event) {
              active.jumpTo({
                center: [event.lng, event.lat],
                zoom: focusZoom(active, event),
                padding: viewPadding(active, coverRatioRef.current),
              });
            }
          }
          setStatus("ready");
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
    source.setData(eventCollection(events, selectedId, focusId, new Set(visitedIds)));
    route.setData(routeCollection(events, selectedId));
  }, [events, selectedId, focusId, visitedIds, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const source = map.getSource("board-labels") as GeoJSONSource | undefined;
    if (!source) return;
    source.setData(boardLabelCollection(events, t.regions));
  }, [events, locale, status, t.regions]);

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
      const previous = path[index - 1];
      const point = path[index];
      if (!previous || !point) continue;
      distance += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
    }
    const duration = Math.min(2400, 600 + distance * 700);
    walkUntil.current = performance.now() + duration;
    if (tokenFrame.current !== null) cancelAnimationFrame(tokenFrame.current);
    const lengths = [0];
    for (let index = 1; index < path.length; index += 1) {
      const previous = path[index - 1];
      const point = path[index];
      if (!previous || !point) continue;
      lengths.push(lengths[index - 1] + Math.hypot(point[0] - previous[0], point[1] - previous[1]));
    }
    const total = lengths[lengths.length - 1] || 1;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const along = eased * total;
      let index = 1;
      while (index < lengths.length - 1 && (lengths[index] ?? 0) < along) index += 1;
      const span = (lengths[index] ?? 0) - (lengths[index - 1] ?? 0) || 1;
      const local = (along - (lengths[index - 1] ?? 0)) / span;
      const startPoint = path[index - 1];
      const endPoint = path[index];
      if (!startPoint || !endPoint) return;
      const lng = startPoint[0] + (endPoint[0] - startPoint[0]) * local;
      const lat = startPoint[1] + (endPoint[1] - startPoint[1]) * local;
      place(lng, lat);
      if (t < 1) tokenFrame.current = requestAnimationFrame(step);
    };
    tokenFrame.current = requestAnimationFrame(step);
    return () => {
      if (tokenFrame.current !== null) cancelAnimationFrame(tokenFrame.current);
    };
  }, [events, selectedId, status]);

  useEffect(() => {
    if (status !== "ready") return;
    let frame = 0;
    let tick = 0;
    const id = window.setInterval(() => {
      const map = mapRef.current;
      if (!map?.getLayer("journey-token")) return;
      const walking = performance.now() < walkUntil.current;
      tick += 1;
      if (!walking && tick % 3 !== 0) return;
      frame = (frame + 1) % (walking ? 4 : 2);
      map.setLayoutProperty("journey-token", "icon-image", `pilgrim-${frame}`);
    }, 180);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (!command || command.token === commandToken.current) return;
    const map = mapRef.current;
    if (!map) return;
    const run = () => {
      if (command.token === commandToken.current) return;
      commandToken.current = command.token;
      const duration = motionDuration();
      const padding = viewPadding(map, coverRatioRef.current);
      if (command.kind === "region" || command.kind === "route") {
        map.fitBounds(journeyBounds(eventsRef.current), { padding, duration, maxZoom: 9.2 });
        return;
      }
      const event = eventsRef.current.find((item) => item.id === command.id);
      if (!event) return;
      map.flyTo({
        center: [event.lng, event.lat],
        zoom: focusZoom(map, event),
        duration,
        padding,
      });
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

  return (
    <div className="pilgrimage-board absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />
      <div className="board-grain" />
      <BoardFrame />
      {egypt ? (
        <button type="button" className="egypt-callout" onClick={() => onSelect(egypt.id)}>
          <span className="egypt-callout-num">{egypt.id}</span>
          <span className="min-w-0 text-left">
            <span className="block font-heading text-base leading-none">{shortPlace(egypt.place)}</span>
            <span className="egypt-hint mt-0.5 block text-[11px] leading-snug text-[#5c4a38]">{t.egyptHint}</span>
          </span>
        </button>
      ) : null}
      <ul className="board-legend pointer-events-none">
        <li className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full border border-[#6b4e2e] bg-[#f6ead2]" />
          {t.legendDone}
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full border border-[#5c4030] bg-[#f0d48a]" />
          {t.legendCurrent}
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full border border-[#a89070] bg-[#efe2c8]" />
          {t.legendFuture}
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block h-0.5 w-3 bg-[#a67c3d]" />
          {t.legendRoute}
        </li>
      </ul>
      {status !== "ready" ? (
        <div className="pointer-events-none absolute inset-x-16 top-20 z-10 flex justify-center px-4">
          <p className="max-w-sm bg-[#f6edd8]/95 px-3 py-2 text-center text-sm text-[#5c4a38] shadow-sm">
            {status === "error" ? errorLabel : loadingLabel}
          </p>
        </div>
      ) : null}
    </div>
  );
}
