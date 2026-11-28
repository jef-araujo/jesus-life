"use client";

import { useEffect, useRef, useState } from "react";
import type { FeatureCollection, LineString, Point } from "geojson";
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
import { publicPath } from "@/lib/base-path";

if (typeof window !== "undefined") {
  setWorkerUrl(publicPath("/maplibre-gl-worker.mjs"));
}
import { ISRAEL_VIEW, routeBounds, withDisplayPoints } from "@/lib/geo";
import type { GospelEvent } from "@/lib/types";

const STYLE = "https://tiles.openfreemap.org/styles/positron";

export type MapCommand =
  | { kind: "event"; id: number; token: number }
  | { kind: "region"; token: number }
  | { kind: "route"; token: number };

type LifeMapProps = {
  events: GospelEvent[];
  selectedId: number;
  onSelect: (id: number) => void;
  command: MapCommand | null;
  /** Fraction of the map covered from the bottom, so the camera keeps the place in view. */
  coverRatio: number;
  loadingLabel: string;
  errorLabel: string;
};

function eventCollection(events: GospelEvent[], selectedId: number): FeatureCollection<Point> {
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
        tone: event.mapTone,
        selected: event.id === selectedId ? 1 : 0,
      },
    })),
  };
}

function routeCollection(events: GospelEvent[]): FeatureCollection<LineString> {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: events.map((event) => [event.lng, event.lat]),
        },
        properties: {},
      },
    ],
  };
}

function motionDuration(): number {
  if (typeof window === "undefined") return 1200;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300;
}

export function LifeMap({ events, selectedId, onSelect, command, coverRatio, loadingLabel, errorLabel }: LifeMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const readyRef = useRef(false);
  const eventsRef = useRef(events);
  const selectedRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  const commandToken = useRef(0);
  const coverRatioRef = useRef(coverRatio);
  coverRatioRef.current = coverRatio;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  eventsRef.current = events;
  selectedRef.current = selectedId;
  onSelectRef.current = onSelect;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = new Map({
      container,
      style: STYLE,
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

    map.on("load", () => {
      map.addSource("route", { type: "geojson", data: routeCollection(eventsRef.current) });
      map.addSource("events", {
        type: "geojson",
        data: eventCollection(eventsRef.current, selectedRef.current),
        cluster: true,
        clusterRadius: 36,
        clusterMaxZoom: 12,
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#7a3e36", "line-width": 2.2, "line-opacity": 0.72 },
      });
      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "events",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#2f3b2e",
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
        id: "event-circle",
        type: "circle",
        source: "events",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": [
            "case",
            ["==", ["get", "selected"], 1],
            "#6e2c28",
            ["==", ["get", "tone"], "tradicional"],
            "#8a5a32",
            ["==", ["get", "tone"], "incerto"],
            "#5e564c",
            "#2f3b2e",
          ],
          "circle-radius": ["case", ["==", ["get", "selected"], 1], 15, 11],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#f6f1e7",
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
        paint: { "text-color": "#f7f3ea" },
      });

      const pointer = (layer: string) => {
        map.on("mouseenter", layer, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layer, () => {
          map.getCanvas().style.cursor = "";
        });
      };
      pointer("event-circle");
      pointer("event-number");
      pointer("clusters");

      const choose = (event: MapMouseEvent) => {
        const features = map.queryRenderedFeatures(event.point, { layers: ["event-circle", "event-number"] });
        const id = Number(features[0]?.properties?.id);
        if (Number.isFinite(id)) onSelectRef.current(id);
      };
      map.on("click", "event-circle", choose);
      map.on("click", "event-number", choose);
      map.on("click", "clusters", async (event) => {
        const feature = event.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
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

    const observer = new ResizeObserver(() => map.resize());
    observer.observe(container);
    mapRef.current = map;

    return () => {
      observer.disconnect();
      map.remove();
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
    source.setData(eventCollection(events, selectedId));
    route.setData(routeCollection(events));
  }, [events, selectedId]);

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
    // setData can make isStyleLoaded() false for a moment. The map is still usable after the first load.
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
