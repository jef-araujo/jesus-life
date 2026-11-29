"use client";

import { useEffect, useRef, useState } from "react";
import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import {
  AttributionControl,
  Map,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
  type GeoJSONSource,
  type MapMouseEvent,
  type PaddingOptions,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { BoardFrame } from "@/components/board-frame";
import { paintCompanyToken } from "@/features/sprites";
import { boardLabelCollection, shortPlace, type RegionNames } from "@/lib/board-labels";
import { publicPath } from "@/lib/base-path";

if (typeof window !== "undefined") {
  setWorkerUrl(publicPath("/maplibre-gl-worker.mjs"));
}
import { ISRAEL_VIEW, isOffBoard, journeyBounds, withDisplayPoints } from "@/lib/geo";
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

function eventCollection(
  events: GospelEvent[],
  selectedId: number,
  focusId: number | null,
  visited: ReadonlySet<number>,
): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: withDisplayPoints(events).map((event) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [event.displayLng, event.displayLat],
      },
      properties: {
        id: event.id,
        n: event.id,
        state: markerState(event.id, selectedId, focusId, visited),
      },
    })),
  };
}

function routeCollection(events: GospelEvent[], selectedId: number): FeatureCollection<LineString> {
  const list = ordered(events);
  return {
    type: "FeatureCollection",
    features: list.slice(0, -1).map((event, index) => {
      const next = list[index + 1];
      return {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [
            [event.lng, event.lat],
            [next.lng, next.lat],
          ],
        },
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

function viewPadding(map: Map, coverRatio: number): PaddingOptions {
  const height = map.getContainer().clientHeight;
  const narrow = map.getContainer().clientWidth < 768;
  const edge = narrow ? 70 : 72;
  const bottom = Math.round(height * coverRatio);
  return { top: edge, bottom: Math.max(edge, bottom + 8), left: edge, right: edge };
}

function focusZoom(map: Map, event: GospelEvent): number {
  if (isOffBoard(event)) return 8.4;
  return Math.max(15.4, map.getZoom());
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
        map.addControl(new AttributionControl({ compact: narrowMap }), "top-left");
        mapRef.current = map;

        map.on("load", () => {
          if (!map || cancelled) return;
          const active = map;
          const visited = new Set(visitedRef.current);
          if (!active.hasImage("journey-token")) {
            active.addImage("journey-token", paintCompanyToken(), { pixelRatio: 2 });
          }
          active.addSource("route", { type: "geojson", data: routeCollection(eventsRef.current, selectedRef.current) });
          active.addSource("events", {
            type: "geojson",
            data: eventCollection(eventsRef.current, selectedRef.current, focusRef.current, visited),
            cluster: true,
            clusterRadius: 36,
            clusterMaxZoom: 12,
          });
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
            id: "route-line",
            type: "line",
            source: "route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": ["case", ["==", ["get", "lit"], 1], "#a67c3d", "#b7a48a"],
              "line-width": ["case", ["==", ["get", "lit"], 1], 3.2, 2.4],
              "line-opacity": ["case", ["==", ["get", "lit"], 1], 0.95, 0.55],
              "line-dasharray": [0.6, 1.5],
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
            id: "clusters",
            type: "circle",
            source: "events",
            filter: ["has", "point_count"],
            paint: {
              "circle-color": "#f4e6c8",
              "circle-radius": ["step", ["get", "point_count"], 16, 6, 18, 14, 22],
              "circle-stroke-width": 2,
              "circle-stroke-color": "#5c4030",
            },
          });
          active.addLayer({
            id: "cluster-count",
            type: "symbol",
            source: "events",
            filter: ["has", "point_count"],
            layout: {
              "text-field": ["get", "point_count_abbreviated"],
              "text-font": ["Noto Sans Bold"],
              "text-size": 12,
            },
            paint: { "text-color": "#3a2a1c" },
          });
          active.addLayer({
            id: "event-halo",
            type: "circle",
            source: "events",
            filter: ["all", ["!", ["has", "point_count"]], ["match", ["get", "state"], ["current", "focus"], true, false]],
            paint: {
              "circle-color": ["match", ["get", "state"], "focus", "#8d2f2a", "#c6a15a"],
              "circle-radius": 20,
              "circle-opacity": 0.28,
              "circle-blur": 0.35,
            },
          });
          active.addLayer({
            id: "event-circle",
            type: "circle",
            source: "events",
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-color": [
                "match",
                ["get", "state"],
                "current",
                "#f0d48a",
                "focus",
                "#f8efe0",
                "done",
                "#f6ead2",
                "future",
                "#efe2c8",
                "#f6ead2",
              ],
              "circle-radius": ["match", ["get", "state"], "current", 15, "focus", 15, "done", 13, "future", 12, 12],
              "circle-stroke-width": 2,
              "circle-stroke-color": [
                "match",
                ["get", "state"],
                "current",
                "#5c4030",
                "focus",
                "#8d2f2a",
                "done",
                "#6b4e2e",
                "future",
                "#a89070",
                "#6b4e2e",
              ],
            },
          });
          active.addLayer({
            id: "event-number",
            type: "symbol",
            source: "events",
            filter: ["!", ["has", "point_count"]],
            layout: {
              "text-field": ["to-string", ["get", "n"]],
              "text-font": ["Noto Sans Bold"],
              "text-size": 11,
              "text-allow-overlap": true,
            },
            paint: { "text-color": "#2c2118" },
          });
          active.addLayer({
            id: "journey-token",
            type: "symbol",
            source: "token",
            layout: {
              "icon-image": "journey-token",
              "icon-size": ["interpolate", ["linear"], ["zoom"], 6.5, 1.05, 10, 0.82, 15, 0.68],
              "icon-anchor": "bottom",
              "icon-offset": [-44, 0],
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
          pointer("clusters");

          const choose = (event: MapMouseEvent) => {
            const features = map?.queryRenderedFeatures(event.point, { layers: ["event-circle", "event-number"] });
            const id = Number(features?.[0]?.properties?.id);
            if (Number.isFinite(id)) onSelectRef.current(id);
          };
          active.on("click", "event-circle", choose);
          active.on("click", "event-number", choose);
          active.on("click", "clusters", async (event) => {
            const feature = event.features?.[0];
            if (!feature || feature.geometry.type !== "Point" || !map) return;
            const source = map.getSource("events") as GeoJSONSource;
            const clusterId = Number(feature.properties?.cluster_id);
            if (!Number.isFinite(clusterId)) return;
            const zoom = await source.getClusterExpansionZoom(clusterId);
            map.easeTo({
              center: feature.geometry.coordinates as [number, number],
              zoom,
              duration: motionDuration(),
              padding: viewPadding(map, coverRatioRef.current),
            });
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
