"use client";

import { Button } from "@/components/ui/button";
import { EventPanel } from "@/components/event-panel";
import { RouteMinimap } from "@/components/route-minimap";
import { ScenePlate } from "@/features/scenes";
import { eventCharacters, eventField } from "@/lib/events";
import { useI18n } from "@/lib/i18n";
import { translatePeople } from "@/lib/names";
import { bibleGatewayUrl } from "@/lib/scripture";
import type { GospelEvent } from "@/lib/types";

type PhaseScreenProps = {
  event: GospelEvent;
  events: GospelEvent[];
  visited: number[];
  onSelect: (id: number) => void;
};

export function PhaseScreen({ event, events, visited, onSelect }: PhaseScreenProps) {
  const { locale, t } = useI18n();
  const title = eventField(event, "title", locale);
  const place = eventField(event, "place", locale);
  const summary = eventField(event, "summary", locale);
  const index = events.findIndex((item) => item.id === event.id);
  const previous = index > 0 ? events[index - 1] : null;
  const next = index >= 0 ? events[index + 1] : undefined;
  const people = translatePeople(eventCharacters(event, locale), locale);
  const phases = t.phases as Record<string, string>;

  return (
    <article className="manuscript-page">
      <ScenePlate place={place} />
      <p className="mt-2 text-center text-xs leading-relaxed text-[#6a5844]">{t.imagePending}</p>

      <p className="mt-4 text-[11px] tracking-[0.18em] text-[#6a5844] uppercase">
        {phases[event.phase] ?? event.phase}
        <span className="px-1.5">·</span>
        {t.spaceLabel.replace("{n}", String(event.id)).replace("{total}", String(events.length))}
      </p>
      <div className="mt-2 flex items-start gap-3">
        <span className="space-seal" aria-hidden>
          {event.id}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-[1.65rem] leading-tight text-balance">{title}</h2>
          <p className="mt-1 font-heading text-lg leading-snug text-[#4a3824]">{place}</p>
          {event.region ? <p className="mt-0.5 text-sm text-[#6a5844]">{event.region}</p> : null}
        </div>
      </div>

      <p className="certainty-line">{event.certainty}</p>
      {event.flags.tradicional ? <p className="mt-2 border-l-2 border-[#8a5a32] py-0.5 pl-3 text-sm leading-relaxed text-[#5c4a38]">{t.bannerTraditional}</p> : null}
      {event.flags.debatida || event.flags.indeterminada || event.flags.aproximada ? (
        <p className="mt-2 border-l-2 border-[#5e564c] py-0.5 pl-3 text-sm leading-relaxed text-[#3f3830]">{t.bannerUncertain}</p>
      ) : null}

      <h3 className="mt-4 text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">{t.summary}</h3>
      <p className="mt-1 font-heading text-[17px] leading-relaxed">{summary}</p>

      <h3 className="mt-4 text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">{t.scripture}</h3>
      <ul className="mt-1 space-y-1.5">
        {event.scripture.map((reference) => (
          <li key={`${reference.display}-${reference.gateway}`}>
            <a
              href={bibleGatewayUrl(reference, locale)}
              target="_blank"
              rel="noreferrer"
              title={t.opensBible}
              className="text-sm break-words underline decoration-[#d9d0c0] underline-offset-4 hover:decoration-[#6e2c28]"
            >
              {reference.display}
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-sm leading-snug">
        <span className="text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">{t.peopleChip}. </span>
        {people.length > 0 ? people.join(" · ") : t.noCompanions}
      </p>
      <p className="mt-1 text-sm leading-snug text-[#5c4a38]">
        <span className="text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">{t.beforeChip}. </span>
        {previous ? eventField(previous, "title", locale) : t.beforeNone}
      </p>

      <div className="mt-4 flex gap-2">
        <Button type="button" variant="outline" className="h-10 flex-1" disabled={!previous} onClick={() => previous && onSelect(previous.id)}>
          {t.previous}
        </Button>
        <Button type="button" className="h-10 flex-1" disabled={!next} onClick={() => next && onSelect(next.id)}>
          {t.next}
        </Button>
      </div>

      <RouteMinimap events={events} currentId={event.id} visited={new Set(visited)} label={t.minimapLabel} />

      <details className="mt-4 border-t border-[#e0d3b8] pt-2">
        <summary className="cursor-pointer py-1 text-sm font-medium">{t.studyNotes}</summary>
        <EventPanel event={event} events={events} studyOnly onSelect={onSelect} />
      </details>
    </article>
  );
}
