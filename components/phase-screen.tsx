"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EventPanel } from "@/components/event-panel";
import { RouteMinimap } from "@/components/route-minimap";
import { SceneVisual } from "@/features/scenes";
import { eventCharacters, eventField } from "@/lib/events";
import { useI18n } from "@/lib/i18n";
import { translatePeople } from "@/lib/names";
import { bibleGatewayUrl } from "@/lib/scripture";
import type { GospelEvent } from "@/lib/types";
import { cn } from "cn";

function clauseClass(clause: string): string {
  const text = clause.toLowerCase();
  if (text.includes("indetermin") || text.includes("debat") || text.includes("aproxim")) {
    return "border-[#5e564c]/30 bg-[#ece7de] text-[#3f3830]";
  }
  if (text.includes("tradi")) return "border-[#8a5a32]/40 bg-[#f3e6d4] text-[#6a4324]";
  return "border-[#2f3b2e]/30 bg-[#2f3b2e] text-[#f6f1e7]";
}

type PhaseScreenProps = {
  event: GospelEvent;
  events: GospelEvent[];
  visited: number[];
  onSelect: (id: number) => void;
  variant?: "stage" | "sheet";
  onBack?: () => void;
};

export function PhaseScreen({ event, events, visited, onSelect, variant = "sheet", onBack }: PhaseScreenProps) {
  const { locale, t } = useI18n();
  const title = eventField(event, "title", locale);
  const place = eventField(event, "place", locale);
  const summary = eventField(event, "summary", locale);
  const index = events.findIndex((item) => item.id === event.id);
  const previous = index > 0 ? events[index - 1] : null;
  const next = index >= 0 ? events[index + 1] : undefined;
  const people = translatePeople(eventCharacters(event, locale), locale);
  const visitedSet = new Set(visited);
  const clauses = event.certainty.split(/\s*\/\s*/).filter(Boolean);
  const milestones = milestoneList(events);
  const labels = t.milestones as Record<string, string>;

  const card = (
    <div className="phase-card">
      <h2 className="phase-title">{title}</h2>
      <p className="phase-refs">
        {event.scripture.map((reference, refIndex) => (
          <span key={`${reference.display}-${reference.gateway}`}>
            {refIndex > 0 ? "; " : null}
            <a href={bibleGatewayUrl(reference, locale)} target="_blank" rel="noreferrer" title={t.opensBible}>
              {reference.display}
            </a>
          </span>
        ))}
      </p>
      <p className="phase-summary">{summary}</p>
      <div className="phase-chips">
        <Chip icon={<PinIcon />} term={t.placeChip} value={place} />
        <Chip icon={<PeopleIcon />} term={t.peopleChip} value={people.length > 0 ? people.join(", ") : t.noCompanions} />
        <Chip icon={<HourIcon />} term={t.beforeChip} value={previous ? eventField(previous, "title", locale) : t.beforeNone} />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {clauses.map((clause) => (
          <Badge key={clause} className={cn("h-auto min-h-6 rounded-full px-2.5 py-1 whitespace-normal", clauseClass(clause))}>
            {clause}
          </Badge>
        ))}
      </div>
      {event.flags.tradicional ? <p className="phase-banner">{t.bannerTraditional}</p> : null}
      {event.flags.debatida || event.flags.indeterminada || event.flags.aproximada ? (
        <p className="phase-banner">{t.bannerUncertain}</p>
      ) : null}
      <div className="phase-nav">
        <Button type="button" variant="outline" className="phase-nav-btn" disabled={!previous} onClick={() => previous && onSelect(previous.id)}>
          ← {t.phasePrevious}
        </Button>
        <Button type="button" className="phase-nav-btn phase-nav-next" disabled={!next} onClick={() => next && onSelect(next.id)}>
          {t.phaseNext} →
        </Button>
      </div>
      <details className="phase-study">
        <summary>{t.studyNotes}</summary>
        <EventPanel event={event} events={events} studyOnly onSelect={onSelect} />
      </details>
    </div>
  );

  const foot = (
    <footer className="phase-foot">
      <div className="phase-timeline">
        <p className="phase-timeline-title">{t.timelineTitle}</p>
        <MilestoneStrip
          milestones={milestones}
          labels={labels}
          currentPhase={event.phase}
          onSelect={onSelect}
        />
      </div>
      <div className="phase-mini">
        <RouteMinimap events={events} currentId={event.id} visited={visitedSet} label={t.minimapLabel} />
      </div>
    </footer>
  );

  if (variant === "stage") {
    return (
      <article className="phase-stage">
        <div className="phase-scene">
          {onBack ? (
            <button type="button" className="phase-back" onClick={onBack}>
              {t.backToMap}
            </button>
          ) : null}
          <SceneVisual id={event.id} place={place} pending={t.imagePending} />
        </div>
        {card}
        {foot}
      </article>
    );
  }

  return (
    <article className="phase-sheet">
      <SceneVisual id={event.id} place={place} pending={t.imagePending} />
      {card}
      {foot}
    </article>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}

function PeopleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="9" cy="8" r="2.4" />
      <circle cx="16" cy="9" r="2" />
      <path d="M4.5 18.5c.6-2.6 2.6-4 4.5-4s3.9 1.4 4.5 4" />
      <path d="M13 14.6c1.4-.4 2.8-.2 4 .8.8.7 1.4 1.7 1.7 3.1" />
    </svg>
  );
}

function HourIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M7 4h10M7 20h10M8 4c0 4 4 5 4 8s-4 4-4 8M16 4c0 4-4 5-4 8s4 4 4 8" />
    </svg>
  );
}

function Chip({ icon, term, value }: { icon: ReactNode; value: string; term: string }) {
  return (
    <div className="phase-chip">
      <span className="phase-chip-icon">{icon}</span>
      <p>
        <span>{term}: </span>
        {value}
      </p>
    </div>
  );
}

type Milestone = { phase: string; id: number };

function milestoneList(events: GospelEvent[]): Milestone[] {
  const list: Milestone[] = [];
  for (const event of events) {
    if (!event.phase || list.some((item) => item.phase === event.phase)) continue;
    list.push({ phase: event.phase, id: event.id });
  }
  return list;
}

function MilestoneStrip({
  milestones,
  labels,
  currentPhase,
  onSelect,
}: {
  milestones: Milestone[];
  labels: Record<string, string>;
  currentPhase: string;
  onSelect: (id: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const current = ref.current?.querySelector<HTMLElement>("[aria-current='true']");
    if (!ref.current || !current) return;
    const left = current.offsetLeft - ref.current.clientWidth / 2 + current.clientWidth / 2;
    ref.current.scrollTo({ left: Math.max(0, left) });
  }, [currentPhase]);

  return (
    <div ref={ref} className="milestone-strip">
      {milestones.map((item, index) => {
        const current = item.phase === currentPhase;
        return (
          <button
            key={item.phase}
            type="button"
            aria-current={current ? "step" : undefined}
            className={cn("milestone", current && "is-current")}
            onClick={() => onSelect(item.id)}
          >
            <span className="milestone-line" data-first={index === 0} data-last={index === milestones.length - 1} />
            <span className="milestone-dot" />
            <span className="milestone-label">{labels[item.phase] ?? item.phase}</span>
          </button>
        );
      })}
    </div>
  );
}
