"use client";

import { useEffect, useRef } from "react";
import { isOffBoard } from "@/lib/geo";
import type { GospelEvent } from "@/lib/types";

type RouteMinimapProps = {
  events: GospelEvent[];
  currentId: number;
  visited: ReadonlySet<number>;
  label: string;
};

export function RouteMinimap({ events, currentId, visited, label }: RouteMinimapProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width < 10 || height < 10) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const context = canvas.getContext("2d");
      if (!context) return;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const onBoard = events.filter((event) => !isOffBoard(event));
      const framed = onBoard.length > 0 ? onBoard : events;
      let west = Infinity;
      let south = Infinity;
      let east = -Infinity;
      let north = -Infinity;
      for (const event of framed) {
        west = Math.min(west, event.lng);
        south = Math.min(south, event.lat);
        east = Math.max(east, event.lng);
        north = Math.max(north, event.lat);
      }
      const pad = 16;
      const spanX = Math.max(east - west, 0.2);
      const spanY = Math.max(north - south, 0.2);
      const project = (lng: number, lat: number): [number, number] => {
        const x = pad + ((lng - west) / spanX) * (width - pad * 2);
        const y = pad + ((north - lat) / spanY) * (height - pad * 2);
        return [x, y];
      };

      context.fillStyle = "#efe4cc";
      context.fillRect(0, 0, width, height);
      context.strokeStyle = "#d9c7a2";
      context.lineWidth = 1;
      context.strokeRect(0.5, 0.5, width - 1, height - 1);

      context.beginPath();
      let drawing = false;
      events.forEach((event) => {
        if (isOffBoard(event)) {
          drawing = false;
          return;
        }
        const [x, y] = project(event.lng, event.lat);
        if (!drawing) {
          context.moveTo(x, y);
          drawing = true;
        } else context.lineTo(x, y);
      });
      context.strokeStyle = "rgba(125, 98, 48, 0.45)";
      context.lineWidth = 1.4;
      context.stroke();

      for (const event of events) {
        if (isOffBoard(event)) continue;
        const [x, y] = project(event.lng, event.lat);
        const current = event.id === currentId;
        const done = visited.has(event.id);
        context.beginPath();
        context.arc(x, y, current ? 4.5 : 2.4, 0, Math.PI * 2);
        context.fillStyle = current ? "#8d6b2f" : done ? "#c6a15a" : "#cfc3ae";
        context.fill();
        if (current) {
          context.beginPath();
          context.arc(x, y, 7.5, 0, Math.PI * 2);
          context.strokeStyle = "#8d6b2f";
          context.lineWidth = 1;
          context.stroke();
        }
      }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [events, currentId, visited]);

  return (
    <div className="mt-3">
      <p className="mb-1 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
      <canvas ref={ref} className="h-36 w-full rounded-md border border-[#e0d3b8] bg-[#efe4cc]" />
    </div>
  );
}
