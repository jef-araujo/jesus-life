"use client";

import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { eventCharacters, eventCompanions, eventField, eventNotes, eventsAtPlace } from "@/lib/events";
import { bibleGatewayUrl } from "@/lib/scripture";
import type { GospelEvent } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { cn } from "cn";

function clauseClass(clause: string): string {
  const text = clause.toLowerCase();
  if (text.includes("indetermin") || text.includes("debat") || text.includes("aproxim")) {
    return "border-[#5e564c]/30 bg-[#ece7de] text-[#3f3830]";
  }
  if (text.includes("tradi")) return "border-[#8a5a32]/40 bg-[#f3e6d4] text-[#6a4324]";
  return "border-[#2f3b2e]/30 bg-[#2f3b2e] text-[#f6f1e7]";
}

function sameNames(left: string[], right: string[]): boolean {
  return [...left].sort().join("\n") === [...right].sort().join("\n");
}

type EventPanelProps = {
  event: GospelEvent;
  events: GospelEvent[];
  onSelect: (id: number) => void;
  /** Study notes only, under the phase screen. */
  studyOnly?: boolean;
  expanded?: boolean;
  onToggleExpanded?: () => void;
};

export function EventPanel({ event, events, expanded = true, onToggleExpanded, onSelect, studyOnly = false }: EventPanelProps) {
  const { locale, t } = useI18n();
  const title = eventField(event, "title", locale);
  const place = eventField(event, "place", locale);
  const summary = eventField(event, "summary", locale);
  const period = eventField(event, "approx_period", locale);
  const jewish = eventField(event, "jewish_context", locale);
  const history = eventField(event, "historical_notes", locale);
  const notes = eventNotes(event, locale);
  const companions = eventCompanions(event, locale);
  const characters = eventCharacters(event, locale);
  const related = eventsAtPlace(events, event);
  const clauses = event.certainty.split(/\s*\/\s*/).filter(Boolean);

  if (studyOnly) {
    return (
      <div>
        <Section title={t.period}>
          <p className="text-sm leading-relaxed">{period}</p>
        </Section>
        <Section title={t.jewish}>
          <p className="text-sm leading-relaxed text-foreground/90">{jewish}</p>
        </Section>
        <Section title={t.history}>
          <p className="text-sm leading-relaxed text-foreground/90">{history}</p>
        </Section>
        {related.length > 0 ? (
          <Section title={t.samePlace}>
            <ul className="space-y-1">
              {related.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className="text-left text-sm underline decoration-[#d9d0c0] underline-offset-4 hover:decoration-[#6e2c28]"
                  >
                    {item.id}. {eventField(item, "title", locale)}
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}
        {notes.length > 0 ? (
          <>
            <Separator className="my-3" />
            <Collapsible>
              <CollapsibleTrigger className="flex w-full items-center justify-between py-1 text-left text-sm font-medium">
                {t.notes}
                <span aria-hidden className="text-muted-foreground">
                  +
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-2 pt-2 text-sm leading-relaxed text-muted-foreground">
                {notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </CollapsibleContent>
            </Collapsible>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <article className="flex h-full max-h-[inherit] min-h-0 flex-1 flex-col overflow-hidden bg-card text-card-foreground">
      <button
        type="button"
        className="flex w-full justify-center pt-2 md:hidden"
        onClick={onToggleExpanded}
        aria-expanded={expanded}
        aria-label={expanded ? t.collapse : t.expand}
      >
        <span className="block h-1 w-10 rounded-full bg-border" />
      </button>
      <header className="shrink-0 border-b border-border px-4 pt-2 pb-3 md:pt-4">
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            {event.phase || t.order} · {event.id}
          </p>
          <h2 className="font-heading text-xl leading-snug text-balance">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {place}
            {event.region ? ` · ${event.region}` : ""}
          </p>
        </div>
      </header>
      <div
        className={cn(
          "min-h-0 overflow-y-auto px-4 pt-1 pb-6 md:flex-1",
          expanded ? "max-md:flex-1" : "max-md:hidden",
        )}
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {clauses.map((clause) => (
            <Badge key={clause} className={cn("h-auto min-h-6 rounded-full px-2.5 py-1 whitespace-normal", clauseClass(clause))}>
              {clause}
            </Badge>
          ))}
        </div>
        {event.flags.tradicional ? (
          <p className="mb-3 border-l-2 border-[#8a5a32] py-0.5 pl-3 text-sm leading-relaxed text-[#5c4a38]">
            {t.bannerTraditional}
          </p>
        ) : null}
        {event.flags.debatida || event.flags.indeterminada || event.flags.aproximada ? (
          <p className="mb-4 border-l-2 border-[#5e564c] py-0.5 pl-3 text-sm leading-relaxed text-[#3f3830]">
            {t.bannerUncertain}
          </p>
        ) : null}

        <Section title={t.scripture}>
          <ul className="space-y-1.5">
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
        </Section>

        <Section title={t.summary}>
          <p className="font-heading text-[17px] leading-relaxed">{summary}</p>
        </Section>
        <Section title={t.period}>
          <p className="text-sm leading-relaxed">{period}</p>
        </Section>
        <Section title={t.jewish}>
          <p className="text-sm leading-relaxed text-foreground/90">{jewish}</p>
        </Section>
        <Section title={t.history}>
          <p className="text-sm leading-relaxed text-foreground/90">{history}</p>
        </Section>
        <Section title={t.characters}>
          {characters.length > 0 ? (
            <p className="text-sm leading-relaxed">{characters.join(" · ")}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{t.noCompanions}</p>
          )}
        </Section>
        {companions.length > 0 && !sameNames(characters, companions) ? (
          <Section title={t.companions}>
            <p className="text-sm leading-relaxed">{companions.join(" · ")}</p>
          </Section>
        ) : null}

        {related.length > 0 ? (
          <Section title={t.samePlace}>
            <ul className="space-y-1">
              {related.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className="text-left text-sm underline decoration-[#d9d0c0] underline-offset-4 hover:decoration-[#6e2c28]"
                  >
                    {item.id}. {eventField(item, "title", locale)}
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {notes.length > 0 ? (
          <>
            <Separator className="my-3" />
            <Collapsible>
              <CollapsibleTrigger className="flex w-full items-center justify-between py-1 text-left text-sm font-medium">
                {t.notes}
                <span aria-hidden className="text-muted-foreground">
                  +
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-2 pt-2 text-sm leading-relaxed text-muted-foreground">
                {notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </CollapsibleContent>
            </Collapsible>
          </>
        ) : null}
      </div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4">
      <h3 className="mb-1 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}
