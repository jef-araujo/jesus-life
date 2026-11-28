"use client";

import { useEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EventPanel } from "@/components/event-panel";
import { RouteMinimap } from "@/components/route-minimap";
import { ScenePlate } from "@/features/scenes";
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
};

export function PhaseScreen({ event, events, visited, onSelect }: PhaseScreenProps) {
  const { locale, t } = useI18n();
  const stripRef = useRef<HTMLDivElement>(null);
  const title = eventField(event, "title", locale);
  const place = eventField(event, "place", locale);
  const summary = eventField(event, "summary", locale);
  const index = events.findIndex((item) => item.id === event.id);
  const previous = index > 0 ? events[index - 1] : null;
  const next = index >= 0 ? events[index + 1] : undefined;
  const people = translatePeople(eventCharacters(event, locale), locale);
  const visitedSet = new Set(visited);
  const clauses = event.certainty.split(/\s*\/\s*/).filter(Boolean);

  useEffect(() => {
    const strip = stripRef.current;
    const current = strip?.querySelector<HTMLElement>("[aria-current='true']");
    if (!strip || !current) return;
    const left = current.offsetLeft - strip.clientWidth / 2 + current.clientWidth / 2;
    strip.scrollTo({ left: Math.max(0, left) });
  }, [event.id]);

  return (
    <article className="px-4 pt-3 pb-6">
      <ScenePlate place={place} />
      <p className="mt-1.5 text-center text-xs leading-relaxed text-muted-foreground">{t.imagePending}</p>

      <p className="mt-3 text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
        {event.phase || t.order} · {t.phaseLabel.replace("{current}", String(event.id)).replace("{total}", String(events.length))}
      </p>
      <h2 className="font-heading text-xl leading-snug text-balance">{title}</h2>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {clauses.map((clause) => (
          <Badge key={clause} className={cn("h-auto min-h-6 rounded-full px-2.5 py-1 whitespace-normal", clauseClass(clause))}>
            {clause}
          </Badge>
        ))}
      </div>
      {event.flags.tradicional ? (
        <p className="mt-2 border-l-2 border-[#8a5a32] py-0.5 pl-3 text-sm leading-relaxed text-[#5c4a38]">{t.bannerTraditional}</p>
      ) : null}
      {event.flags.debatida || event.flags.indeterminada || event.flags.aproximada ? (
        <p className="mt-2 border-l-2 border-[#5e564c] py-0.5 pl-3 text-sm leading-relaxed text-[#3f3830]">{t.bannerUncertain}</p>
      ) : null}

      <ul className="mt-3 space-y-1.5">
        {event.scripture.map((reference) => (
          <li key={`${reference.display}-${reference.gateway}`}>
            <a
              href={bibleGatewayUrl(reference, locale)}
              target="_blank"
              rel="noreferrer"
              title={t.opensBible}
              className="text-sm underline decoration-[#d9d0c0] underline-offset-4 hover:decoration-[#6e2c28]"
            >
              {reference.display}
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-3 font-heading text-[17px] leading-relaxed">{summary}</p>

      <div className="mt-3 flex flex-col gap-2">
        <Chip term={t.placeChip} value={place} />
        <Chip term={t.peopleChip} value={people.length > 0 ? people.join(" · ") : t.noCompanions} />
        <Chip term={t.beforeChip} value={previous ? eventField(previous, "title", locale) : t.beforeNone} />
      </div>

      <div className="mt-3 flex gap-2">
        <Button type="button" variant="outline" className="h-10 flex-1" disabled={!previous} onClick={() => previous && onSelect(previous.id)}>
          {t.previous}
        </Button>
        <Button type="button" className="h-10 flex-1" disabled={!next} onClick={() => next && onSelect(next.id)}>
          {t.next}
        </Button>
      </div>

      <div ref={stripRef} className="mt-3 flex gap-1 overflow-x-auto pb-1" aria-label={t.order}>
        {events.map((item) => {
          const current = item.id === event.id;
          const done = visitedSet.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              aria-current={current ? "true" : undefined}
              aria-label={eventField(item, "title", locale)}
              onClick={() => onSelect(item.id)}
              className={cn(
                "size-7 shrink-0 rounded-full text-[10px] tabular-nums",
                current && "bg-[#8d6b2f] text-[#fff8e8]",
                !current && done && "bg-[#e4c98a] text-[#2a2116]",
                !current && !done && "bg-[#e7e0d2] text-[#5e564c]",
              )}
            >
              {item.id}
            </button>
          );
        })}
      </div>

      <RouteMinimap events={events} currentId={event.id} visited={visitedSet} label={t.minimapLabel} />

      <details className="mt-4 border-t border-border pt-2" open>
        <summary className="cursor-pointer py-1 text-sm font-medium">{t.studyNotes}</summary>
        <EventPanel event={event} events={events} studyOnly onSelect={onSelect} />
      </details>
    </article>
  );
}

function Chip({ term, value }: { term: string; value: string }) {
  return (
    <div className="rounded-md border border-[#e0d3b8] bg-[#f7f1e4] px-2.5 py-1.5">
      <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">{term}</p>
      <p className="text-sm leading-snug">{value}</p>
    </div>
  );
}
