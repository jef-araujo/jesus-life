"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CompanionsPanel } from "@/components/companions-panel";
import { LifeMap, type MapCommand } from "@/components/life-map";
import { PhaseScreen } from "@/components/phase-screen";
import { TimelineBar } from "@/components/timeline-bar";
import { QuizPanel } from "@/features/quiz/quiz-panel";
import { dataset, eventField } from "@/lib/events";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { clearProgress, readProgress, writeProgress } from "@/lib/progress";
import { cn } from "cn";

function StudyMap() {
  const { locale, setLocale, t } = useI18n();
  const events = dataset.events;
  const [selectedId, setSelectedId] = useState(events[0]?.id ?? 1);
  const [visited, setVisited] = useState<number[]>([]);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizEventId, setQuizEventId] = useState<number | null>(null);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [command, setCommand] = useState<MapCommand | null>(null);
  const token = useRef(0);
  const booted = useRef(false);
  const indexRef = useRef<HTMLDialogElement>(null);
  const aboutRef = useRef<HTMLDialogElement>(null);
  const resetRef = useRef<HTMLDialogElement>(null);
  const selected = events.find((event) => event.id === selectedId) ?? events[0];
  const phases = t.phases as Record<string, string>;

  const go = useCallback((id: number, fly: boolean) => {
    setSelectedId(id);
    setFocusId(null);
    setExpanded(true);
    if (!fly) return;
    token.current += 1;
    setCommand({ kind: "event", id, token: token.current });
  }, []);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const valid = new Set(events.map((event) => event.id));
    const stored = readProgress(valid);
    setVisited(stored.visited);
    setQuizCorrect(stored.quizCorrect);
    setQuizAnswered(stored.quizAnswered);
    setHydrated(true);
    if (stored.current && stored.current !== (events[0]?.id ?? 1)) go(stored.current, true);
  }, [events, go]);

  useEffect(() => {
    if (!hydrated) return;
    setVisited((current) => (current.includes(selectedId) ? current : [...current, selectedId].sort((a, b) => a - b)));
  }, [hydrated, selectedId]);

  useEffect(() => {
    if (!hydrated) return;
    writeProgress({ visited, current: selectedId, quizCorrect, quizAnswered });
  }, [hydrated, visited, selectedId, quizCorrect, quizAnswered]);

  const view = (kind: "region" | "route") => {
    token.current += 1;
    setCommand({ kind, token: token.current });
  };

  const openQuiz = () => {
    setQuizOpen(true);
    setExpanded(true);
  };

  const focusQuestion = useCallback((id: number | null) => {
    setQuizEventId(id);
    if (id == null) {
      setFocusId(null);
      return;
    }
    setFocusId(id);
    token.current += 1;
    setCommand({ kind: "look", id, token: token.current });
  }, []);

  const advancePawn = () => {
    const index = events.findIndex((item) => item.id === selectedId);
    const next = events[index + 1];
    if (next) go(next.id, true);
    else setFocusId(null);
  };

  const revealSpace = (id: number) => {
    setFocusId(id);
    token.current += 1;
    setCommand({ kind: "look", id, token: token.current });
  };

  const followPawn = () => {
    setFocusId(null);
    token.current += 1;
    setCommand({ kind: "event", id: selectedId, token: token.current });
  };

  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const apply = () => setNarrow(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (quizOpen) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const index = events.findIndex((item) => item.id === selectedId);
      const next = events[index + (event.key === "ArrowRight" ? 1 : -1)];
      if (next) go(next.id, true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [events, go, quizOpen, selectedId]);

  if (!selected) {
    return <p className="p-6 text-sm">{t.mapError}</p>;
  }

  const groups: { phase: string; events: typeof events }[] = [];
  for (const event of events) {
    const last = groups[groups.length - 1];
    if (!last || last.phase !== event.phase) groups.push({ phase: event.phase, events: [event] });
    else last.events.push(event);
  }
  const atEnd = selected.id >= (events[events.length - 1]?.id ?? selected.id);

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[#e0d3b8] bg-[#f6edd8] px-3 py-2 sm:px-4">
        <div className="min-w-[10rem] flex-1">
          <p className="font-heading text-xl leading-none tracking-tight">Jesus Life</p>
          <p className="mt-1 text-xs leading-snug text-muted-foreground">
            {t.tagline}
            <span className="px-1">·</span>
            {t.seenCount.replace("{seen}", String(visited.length)).replace("{total}", String(events.length))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" variant="outline" className="h-9" onClick={() => view("region")}>
            {t.region}
          </Button>
          <Button type="button" variant="outline" className="h-9" onClick={() => view("route")}>
            {t.route}
          </Button>
          <Button type="button" variant="outline" className="h-9" onClick={() => indexRef.current?.showModal()}>
            {t.index}
          </Button>
          <Button type="button" variant="ghost" className="h-9" onClick={() => aboutRef.current?.showModal()}>
            {t.about}
          </Button>
          <Button type="button" variant="outline" className="h-9 border-[#8d6b2f] bg-[#f3e2c0] font-medium" onClick={openQuiz}>
            {t.quiz}
          </Button>
          <Button type="button" variant="destructive" className="h-9" onClick={() => resetRef.current?.showModal()}>
            <Eraser aria-hidden />
            {t.reset}
          </Button>
          <div className="ml-1 flex rounded-md border border-border p-0.5" role="group" aria-label={t.language}>
            <button
              type="button"
              className={cn("h-8 rounded px-2 text-xs", locale === "pt-BR" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
              aria-pressed={locale === "pt-BR"}
              onClick={() => setLocale("pt-BR")}
            >
              {t.langPt}
            </button>
            <button
              type="button"
              className={cn("h-8 rounded px-2 text-xs", locale === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
              aria-pressed={locale === "en"}
              onClick={() => setLocale("en")}
            >
              {t.langEn}
            </button>
          </div>
        </div>
      </header>
      {dataset.reviewMeta.provisional ? (
        <button
          type="button"
          onClick={() => aboutRef.current?.showModal()}
          className="border-b bg-[#f3e6d4] px-3 py-1.5 text-left text-xs text-[#5c4530] sm:px-4"
        >
          {t.provisional}
        </button>
      ) : null}
      <ul className="flex gap-3 overflow-x-auto border-b border-[#e0d3b8] bg-[#f6edd8] px-3 py-1.5 text-[10px] text-muted-foreground md:hidden">
        <li className="flex shrink-0 items-center gap-1.5">
          <span className="inline-block size-2 rounded-full border border-[#6b4e2e] bg-[#f6ead2]" />
          {t.legendDone}
        </li>
        <li className="flex shrink-0 items-center gap-1.5">
          <span className="inline-block size-2 rounded-full border border-[#5c4030] bg-[#f0d48a]" />
          {t.legendCurrent}
        </li>
        <li className="flex shrink-0 items-center gap-1.5">
          <span className="inline-block size-2 rounded-full border border-[#a89070] bg-[#efe2c8]" />
          {t.legendFuture}
        </li>
      </ul>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
        <div className="relative min-h-0 flex-1">
          <LifeMap
            events={events}
            selectedId={selected.id}
            focusId={focusId}
            visitedIds={visited}
            onSelect={(id) => {
              if (quizOpen) return;
              go(id, true);
            }}
            command={command}
            coverRatio={narrow && expanded ? 0.46 : 0}
            loadingLabel={t.loadingMap}
            errorLabel={t.mapError}
          />
        </div>
        <aside
          className={cn(
            "absolute inset-x-0 bottom-0 z-20 flex min-h-0 w-full flex-col overflow-hidden border-t border-[#e0d3b8] bg-[#f4e6c8] shadow-[0_-8px_24px_rgba(42,36,28,0.08)]",
            expanded ? "h-[46%] max-h-full" : "h-auto",
            "md:static md:z-auto md:h-full md:max-h-none md:w-[min(28rem,40vw)] md:border-t-0 md:border-l md:shadow-none",
          )}
        >
          <button
            type="button"
            className="flex w-full justify-center pt-2 md:hidden"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-label={expanded ? t.collapse : t.expand}
          >
            <span className="block h-1 w-10 rounded-full bg-[#c6b08a]" />
          </button>
          {!expanded ? (
            <button type="button" className="flex items-center gap-3 px-4 pt-1 pb-3 text-left md:hidden" onClick={() => setExpanded(true)}>
              <span className="space-seal space-seal-sm">{selected.id}</span>
              <span className="min-w-0">
                <span className="block truncate font-heading text-base">{eventField(selected, "title", locale)}</span>
                <span className="block truncate text-xs text-[#6a5844]">{eventField(selected, "place", locale)}</span>
              </span>
            </button>
          ) : null}
          <div className={cn("min-h-0 flex-1 overflow-y-auto", !expanded && "max-md:hidden")}>
            {quizOpen ? (
              <QuizPanel
                events={events}
                visited={visited}
                score={{ correct: quizCorrect, answered: quizAnswered }}
                canAdvance={!atEnd}
                onScore={(next) => {
                  setQuizCorrect(next.correct);
                  setQuizAnswered(next.answered);
                }}
                onCorrect={advancePawn}
                onWrong={revealSpace}
                onFollow={followPawn}
                onFocus={focusQuestion}
                onClose={() => {
                  setQuizOpen(false);
                  setQuizEventId(null);
                  setFocusId(null);
                }}
              />
            ) : (
              <>
                <PhaseScreen event={selected} events={events} visited={visited} onSelect={(id) => go(id, true)} />
                <CompanionsPanel eventId={selected.id} />
              </>
            )}
          </div>
        </aside>
      </div>
      <TimelineBar
        events={events}
        selected={quizOpen && quizEventId != null ? (events.find((event) => event.id === quizEventId) ?? selected) : selected}
        disabled={quizOpen}
        onSelect={(id) => go(id, true)}
      />
      <p className="map-credit">{t.mapCredit}</p>

      <dialog ref={indexRef} className="manuscript-dialog m-auto w-[min(36rem,calc(100%-1.5rem))]">
        <div className="flex items-center justify-between border-b border-[#e0d3b8] px-4 py-3">
          <h2 className="font-heading text-lg">{t.indexTitle.replace("{total}", String(events.length))}</h2>
          <Button type="button" variant="ghost" onClick={() => indexRef.current?.close()}>
            {t.close}
          </Button>
        </div>
        <ScrollArea className="h-[min(70dvh,36rem)]">
          <div className="px-3 py-3">
            {groups.map((group) => (
              <section key={group.phase} className="mb-3">
                <h3 className="px-2 py-1 font-heading text-base text-[#5a3b24]">{phases[group.phase] ?? group.phase}</h3>
                <ol>
                  {group.events.map((event) => (
                    <li key={event.id}>
                      <button
                        type="button"
                        className={cn(
                          "flex w-full gap-3 px-2 py-2 text-left text-sm hover:bg-[#f3e6d0]",
                          event.id === selected.id && "bg-[#f3e6d0]",
                        )}
                        onClick={() => {
                          go(event.id, true);
                          indexRef.current?.close();
                        }}
                      >
                        <span className="w-7 shrink-0 tabular-nums text-[#6a5844]">{event.id}</span>
                        <span className="min-w-0">
                          <span className="block">{eventField(event, "title", locale)}</span>
                          <span className="block text-xs leading-snug text-[#6a5844]">{eventField(event, "place", locale)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </ScrollArea>
      </dialog>

      <dialog ref={aboutRef} className="manuscript-dialog m-auto w-[min(38rem,calc(100%-1.5rem))]">
        <div className="flex items-center justify-between border-b border-[#e0d3b8] px-4 py-3">
          <h2 className="font-heading text-lg">{t.aboutTitle}</h2>
          <Button type="button" variant="ghost" onClick={() => aboutRef.current?.close()}>
            {t.close}
          </Button>
        </div>
        <div className="max-h-[min(70dvh,34rem)] space-y-3 overflow-y-auto px-4 py-4 text-sm leading-relaxed">
          {t.aboutParagraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {dataset.reviewMeta.source ? (
            <p>
              <span className="text-muted-foreground">{t.metaSource}. </span>
              {dataset.reviewMeta.source}
            </p>
          ) : null}
          {dataset.reviewMeta.reviewedBy ? (
            <p>
              <span className="text-muted-foreground">{t.metaReviewed}. </span>
              {dataset.reviewMeta.reviewedBy}
              {dataset.reviewMeta.reviewDate ? ` (${dataset.reviewMeta.reviewDate})` : ""}
            </p>
          ) : null}
          {dataset.reviewMeta.chronologyBasis ? (
            <p>
              <span className="text-muted-foreground">{t.metaChronology}. </span>
              {dataset.reviewMeta.chronologyBasis}
            </p>
          ) : null}
          {dataset.reviewMeta.certaintyValues ? (
            <p>
              <span className="text-muted-foreground">{t.metaCertainty}. </span>
              {dataset.reviewMeta.certaintyValues}
            </p>
          ) : null}
          {dataset.reviewMeta.textPolicy ? (
            <p>
              <span className="text-muted-foreground">{t.metaPolicy}. </span>
              {dataset.reviewMeta.textPolicy}
            </p>
          ) : null}
          {dataset.reviewMeta.suggestedMissing.length > 0 ? (
            <div className="space-y-2 border-t border-[#e0d3b8] pt-3">
              <h3 className="font-heading text-base">{t.suggestedTitle}</h3>
              <p className="text-muted-foreground">{t.suggestedNote}</p>
              <ul className="space-y-2">
                {dataset.reviewMeta.suggestedMissing.map((item) => (
                  <li key={item.title}>
                    <span className="font-medium">{item.title}</span>
                    {item.scriptures ? ` — ${item.scriptures}` : ""}
                    {item.placement ? <span className="block text-muted-foreground">{item.placement}</span> : null}
                    {item.added ? (
                      <span className="block text-muted-foreground">
                        {t.suggestedAdded.replace("{id}", String(item.eventId ?? ""))}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </dialog>

      <dialog ref={resetRef} className="manuscript-dialog m-auto w-[min(28rem,calc(100%-1.5rem))]">
        <div className="px-4 py-4">
          <h2 className="font-heading text-lg">{t.resetTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.resetBody}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => resetRef.current?.close()}>
              {t.cancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                clearProgress();
                setVisited([]);
                setQuizCorrect(0);
                setQuizAnswered(0);
                setFocusId(null);
                setQuizOpen(false);
                resetRef.current?.close();
                const first = events[0];
                if (first) go(first.id, true);
              }}
            >
              {t.resetConfirm}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function LifeApp() {
  return (
    <I18nProvider>
      <StudyMap />
    </I18nProvider>
  );
}
