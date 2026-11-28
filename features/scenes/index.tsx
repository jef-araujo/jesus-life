"use client";

import { useEffect, useState } from "react";
import { publicPath } from "@/lib/base-path";

/**
 * Scene plate for one event. A file at public/scenes/<id>.webp replaces the
 * landscape placeholder when it is present. The plate does not invent people.
 */

export function SceneVisual({
  id,
  place,
  pending,
}: {
  id: number;
  place: string;
  pending: string;
}) {
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    const src = publicPath(`/scenes/${id}.webp`);
    const probe = new window.Image();
    let active = true;
    probe.onload = () => {
      if (active) setPhoto(src);
    };
    probe.onerror = () => {
      if (active) setPhoto(null);
    };
    setPhoto(null);
    probe.src = src;
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <figure className="scene-visual">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="scene-photo" />
      ) : (
        <Landscape place={place} />
      )}
      {photo ? null : <figcaption>{pending}</figcaption>}
    </figure>
  );
}

function Landscape({ place }: { place: string }) {
  return (
    <svg viewBox="0 0 960 640" className="scene-landscape" role="img" aria-label={place}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e7c99a" />
          <stop offset="45%" stopColor="#f0d7b0" />
          <stop offset="100%" stopColor="#c9845a" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8eafbf" />
          <stop offset="100%" stopColor="#5d7f92" />
        </linearGradient>
      </defs>
      <rect width="960" height="640" fill="url(#sky)" />
      <circle cx="760" cy="150" r="46" fill="#f6e2b8" opacity="0.9" />
      <path d="M0 300 C140 250 260 280 400 246 C560 208 700 230 960 210 L960 390 L0 390 Z" fill="#c4a07a" />
      <path d="M0 340 C180 300 340 360 520 320 C700 280 820 330 960 300 L960 460 L0 460 Z" fill="#a67c52" />
      <path d="M0 410 C220 370 380 430 560 400 C740 370 860 410 960 390 L960 640 L0 640 Z" fill="url(#water)" />
      <path d="M0 470 C200 500 360 450 560 490 C740 520 860 480 960 500 L960 640 L0 640 Z" fill="#6f8fa0" opacity="0.35" />
    </svg>
  );
}
