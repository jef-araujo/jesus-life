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
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { paintCompanyToken, paintStar } from "@/features/sprites";
import { publicPath } from "@/lib/base-path";

if (typeof window !== "undefined") {
  setWorkerUrl(publicPath("/maplibre-gl-worker.mjs"));
}
import { ISRAEL_VIEW, routeBounds, withDisplayPoints } from "@/lib/geo";
import { loadParchmentStyle } from "@/lib/map-style";
import type { GospelEvent } from "@/lib/types";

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
};

function ordered(events: GospelEvent[]): GospelEvent[] {
  return [...events].sort((a, b) => a.id - b.id);
}

function markerState(id: number, selectedId: number, visited: ReadonlySet<number>): MarkerState {
  if (id === selectedId) return "current";
  if (visited.has(id)) return "done";
  return "future";
}

function eventCollection(events: GospelEvent[], selectedId: number, visited: ReadonlySet<number>): FeatureCollection<Point> {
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
        state: markerState(event.id, selectedId, visited),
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

export function LifeMap({
  events,
  selectedId,
  visitedIds,
  onSelect,
  command,
  coverRatio,
  loadingLabel,
  errorLabel,
}: LifeMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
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

  eventsRef.current = events;
  selectedRef.current = selectedId;
  visitedRef.current = visitedIds;
  onSelectRef.current = onSelect;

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
          minZoom: 5,
          maxZoom: 17,
          maxPitch: 0,
          keyboard: false,
          attributionControl: false,
          fadeDuration: 0,
        });
        map.addControl(new NavigationControl({ showCompass: false, visualizePitch: false }), "top-left");
        map.addControl(new ScaleControl({ maxWidth: 110, unit: "metric" }), "top-left");
        map.addControl(new AttributionControl({ compact: true }), "top-right");
        mapRef.current = map;

        map.on("load", () => {
          if (!map || cancelled) return;
          const active = map;
          const visited = new Set(visitedRef.current);
          if (!active.hasImage("journey-token")) active.addImage("journey-token", paintCompanyToken(), { pixelRatio: 2 });
          if (!active.hasImage("journey-star")) active.addImage("journey-star", paintStar(), { pixelRatio: 2 });
          active.addSource("route", { type: "geojson", data: routeCollection(eventsRef.current, selectedRef.current) });
          active.addSource("events", {
            type: "geojson",
            data: eventCollection(eventsRef.current, selectedRef.current, visited),
            cluster: true,
            clusterRadius: 36,
            clusterMaxZoom: 12,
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
              "line-color": "#6b5228",
              "line-width": 4.4,
              "line-opacity": ["case", ["==", ["get", "lit"], 1], 0.85, 0.28],
            },
          });
          map.addLayer({
            id: "route-line",
            type: "line",
            source: "route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": ["case", ["==", ["get", "lit"], 1], "#e6c36a", "#c4b48a"],
              "line-width": 2.2,
              "line-opacity": ["case", ["==", ["get", "lit"], 1], 0.95, 0.45],
            },
          });
          map.addLayer({
            id: "clusters",
            type: "circle",
            source: "events",
            filter: ["has", "point_count"],
            paint: {
              "circle-color": "#6b5428",
              "circle-radius": ["step", ["get", "point_count"], 15, 6, 18, 14, 22],
              "circle-stroke-width": 2,
              "circle-stroke-color": "#f6f1e7",
            },
          });
          map.addLayer({
            id: "cluster-count",
            type: "symbol",
            source: "events",
            filter: ["has", "point_count"],
            layout: {
              "text-field": ["get", "point_count_abbreviated"],
              "text-font": ["Noto Sans Bold"],
              "text-size": 12,
            },
            paint: { "text-color": "#f7f3ea" },
          });
          map.addLayer({
            id: "event-halo",
            type: "circle",
            source: "events",
            filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "state"], "current"]],
            paint: {
              "circle-color": "#e0b84a",
              "circle-radius": 22,
              "circle-opacity": 0.35,
              "circle-blur": 0.45,
            },
          });
          map.addLayer({
            id: "event-circle",
            type: "circle",
            source: "events",
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-color": ["match", ["get", "state"], "current", "#8d6b2f", "done", "#c6a15a", "future", "#d5cbb8", "#c6a15a"],
              "circle-radius": ["match", ["get", "state"], "current", 15, "done", 12, "future", 10, 11],
              "circle-opacity": ["match", ["get", "state"], "future", 0.72, 1],
              "circle-stroke-width": ["match", ["get", "state"], "current", 3, 2],
              "circle-stroke-color": ["match", ["get", "state"], "current", "#f0d78c", "future", "#efe6d6", "#f6f1e7"],
            },
          });
          map.addLayer({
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
            paint: {
              "text-color": ["match", ["get", "state"], "current", "#fff8e8", "done", "#2a2116", "future", "#5c5348", "#2a2116"],
              "text-opacity": ["match", ["get", "state"], "future", 0.8, 1],
            },
          });
          map.addLayer({
            id: "event-star",
            type: "symbol",
            source: "events",
            filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "state"], "done"]],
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
          pointer("clusters");

          const choose = (event: MapMouseEvent) => {
            const features = map?.queryRenderedFeatures(event.point, { layers: ["event-circle", "event-number"] });
            const id = Number(features?.[0]?.properties?.id);
            if (Number.isFinite(id)) onSelectRef.current(id);
          };
          map.on("click", "event-circle", choose);
          map.on("click", "event-number", choose);
          map.on("click", "clusters", async (event) => {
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
            });
          });

          readyRef.current = true;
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
    source.setData(eventCollection(events, selectedId, new Set(visitedIds)));
    route.setData(routeCollection(events, selectedId));
  }, [events, selectedId, visitedIds, status]);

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
      if (command.kind === "region") {
        map.flyTo({ center: ISRAEL_VIEW.center, zoom: ISRAEL_VIEW.zoom, duration, padding });
        return;
      }
      if (command.kind === "route") {
        map.fitBounds(routeBounds(eventsRef.current), { padding, duration, maxZoom: 8.2 });
        return;
      }
      const event = eventsRef.current.find((item) => item.id === command.id);
      if (!event) return;
      const zoom = map.getZoom() < 15.5 ? 16 : map.getZoom();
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

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />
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
