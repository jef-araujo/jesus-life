"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CompanionsPanel } from "@/components/companions-panel";
import { LifeMap, type MapCommand } from "@/components/life-map";
import { PhaseScreen } from "@/components/phase-screen";
import { dataset, eventField } from "@/lib/events";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { clearProgress, readProgress, writeProgress } from "@/lib/progress";
import { cn } from "cn";

function StudyMap() {
  const { locale, setLocale, t } = useI18n();
  const events = dataset.events;
  const [selectedId, setSelectedId] = useState(events[0]?.id ?? 1);
  const [visited, setVisited] = useState<number[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [stage, setStage] = useState<"map" | "phase">("map");
  const [sheetTab, setSheetTab] = useState<"phase" | "company">("phase");
  const [narrow, setNarrow] = useState(false);
  const [command, setCommand] = useState<MapCommand | null>(null);
  const token = useRef(0);
  const booted = useRef(false);
  const indexRef = useRef<HTMLDialogElement>(null);
  const aboutRef = useRef<HTMLDialogElement>(null);
  const resetRef = useRef<HTMLDialogElement>(null);
  const selected = events.find((event) => event.id === selectedId) ?? events[0];

  const go = useCallback((id: number, fly: boolean) => {
    setSelectedId(id);
    setExpanded(true);
    setSheetTab("phase");
    if (!window.matchMedia("(max-width: 767px)").matches) setStage("phase");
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
    setHydrated(true);
    if (stored.current && stored.current !== (events[0]?.id ?? 1)) go(stored.current, true);
  }, [events, go]);

  useEffect(() => {
    if (!hydrated) return;
    setVisited((current) => (current.includes(selectedId) ? current : [...current, selectedId].sort((a, b) => a - b)));
  }, [hydrated, selectedId]);

  useEffect(() => {
    if (!hydrated) return;
    writeProgress({ visited, current: selectedId });
  }, [hydrated, visited, selectedId]);

  const view = (kind: "region" | "route") => {
    token.current += 1;
    setCommand({ kind, token: token.current });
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
  }, [events, go, selectedId]);

  if (!selected) {
    return <p className="p-6 text-sm">{t.mapError}</p>;
  }

  return (
    <div className="journey-app flex h-dvh flex-col text-[#3a2a1c]">
      <header className="journey-bar">
        <div className="journey-brand">
          <p className="font-heading text-[1.65rem] leading-none tracking-tight">Jesus Life</p>
        </div>
        <button type="button" className="journey-phase" onClick={() => (narrow ? setExpanded(true) : setStage("phase"))}>
          <span className="journey-rule" />
          <span>{t.phaseLabel.replace("{current}", String(selected.id)).replace("{total}", String(events.length))}</span>
          <span className="journey-rule" />
        </button>
        <Compass />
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
          <Button type="button" variant="outline" className="h-9" onClick={() => resetRef.current?.showModal()}>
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
      <ul className="flex gap-3 overflow-x-auto border-b px-3 py-1.5 text-[10px] text-muted-foreground md:hidden">
        <li className="flex shrink-0 items-center gap-1.5">
          <span className="inline-block size-2 rounded-full bg-[#c6a15a]" />
          {t.legendDone}
        </li>
        <li className="flex shrink-0 items-center gap-1.5">
          <span className="inline-block size-2 rounded-full bg-[#8d6b2f]" />
          {t.legendCurrent}
        </li>
        <li className="flex shrink-0 items-center gap-1.5">
          <span className="inline-block size-2 rounded-full bg-[#d5cbb8]" />
          {t.legendFuture}
        </li>
      </ul>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
        {!narrow && stage === "phase" ? (
          <PhaseScreen
            variant="stage"
            event={selected}
            events={events}
            visited={visited}
            onSelect={(id) => go(id, true)}
            onBack={() => {
              setStage("map");
              view("region");
            }}
          />
        ) : null}
        <div className={cn("relative min-h-0 flex-1", !narrow && stage === "phase" && "hidden")}>
          <LifeMap
            events={events}
            selectedId={selected.id}
            visitedIds={visited}
            onSelect={(id) => go(id, true)}
            command={command}
            coverRatio={narrow && expanded ? 0.55 : 0}
            loadingLabel={t.loadingMap}
            errorLabel={t.mapError}
            locale={locale}
            egyptLabel={t.egyptLabel}
          />
          <ul className="pointer-events-none absolute bottom-3 left-3 z-10 hidden max-w-none space-y-1 bg-card px-2.5 py-2 text-[11px] leading-snug text-foreground shadow-sm md:block">
            <li className="flex items-center gap-2">
              <span className="inline-block size-2.5 rounded-full bg-[#c6a15a]" />
              {t.legendDone}
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-block size-2.5 rounded-full bg-[#8d6b2f]" />
              {t.legendCurrent}
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-block size-2.5 rounded-full bg-[#d5cbb8]" />
              {t.legendFuture}
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-block h-0.5 w-3 bg-[#e6c36a]" />
              {t.legendRoute}
            </li>
          </ul>
        </div>
        <aside
          className={cn(
            "company-drawer absolute inset-x-0 bottom-0 z-20 flex min-h-0 w-full flex-col overflow-hidden md:static md:z-auto md:h-full md:max-h-none md:w-[17.5rem] md:shrink-0",
            expanded ? "h-[58%] max-h-full" : "h-auto",
            !narrow && stage === "phase" && "hidden",
          )}
        >
          <button
            type="button"
            className="flex w-full items-center gap-3 px-3 py-2 md:hidden"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-label={expanded ? t.collapse : t.expand}
          >
            <span className="mx-auto block h-1 w-10 shrink-0 rounded-full bg-[#c4b08a]" />
            {!expanded ? <span className="min-w-0 flex-1 truncate text-left font-heading text-sm">{eventField(selected, "title", locale)}</span> : null}
          </button>
          <div className={cn("flex border-b md:hidden", !expanded && "hidden")}>
            <button
              type="button"
              className={cn("h-9 flex-1 text-sm", sheetTab === "phase" ? "border-b-2 border-[#8d6b2f] font-medium" : "text-muted-foreground")}
              onClick={() => setSheetTab("phase")}
            >
              {t.tabPhase}
            </button>
            <button
              type="button"
              className={cn("h-9 flex-1 text-sm", sheetTab === "company" ? "border-b-2 border-[#8d6b2f] font-medium" : "text-muted-foreground")}
              onClick={() => setSheetTab("company")}
            >
              {t.tabCompany}
            </button>
          </div>
          <div className={cn("flex min-h-0 flex-1 flex-col", !expanded && "max-md:hidden")}>
            <div className={cn("hidden min-h-0 flex-1 overflow-y-auto md:block", sheetTab === "company" && "max-md:block max-md:flex-1")}>
              <CompanionsPanel eventId={selected.id} />
            </div>
            <div className={cn("min-h-0 flex-1 overflow-y-auto md:hidden", sheetTab !== "phase" && "max-md:hidden")}>
              <PhaseScreen event={selected} events={events} visited={visited} onSelect={(id) => go(id, true)} />
            </div>
          </div>
        </aside>
      </div>

      <dialog
        ref={indexRef}
        className="m-auto w-[min(36rem,calc(100%-1.5rem))] border border-border bg-card p-0 text-foreground backdrop:bg-[#2a241c]/40"
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="font-heading text-lg">{t.indexTitle.replace("{total}", String(events.length))}</h2>
          <Button type="button" variant="ghost" onClick={() => indexRef.current?.close()}>
            {t.close}
          </Button>
        </div>
        <ScrollArea className="h-[min(70dvh,36rem)]">
          <ol className="px-2 py-2">
            {events.map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full gap-3 px-2 py-2 text-left text-sm hover:bg-muted",
                    event.id === selected.id && "bg-muted",
                  )}
                  onClick={() => {
                    go(event.id, true);
                    indexRef.current?.close();
                  }}
                >
                  <span className="w-7 shrink-0 tabular-nums text-muted-foreground">{event.id}</span>
                  <span>
                    <span className="block">{eventField(event, "title", locale)}</span>
                    <span className="block text-xs text-muted-foreground">{eventField(event, "place", locale)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </ScrollArea>
      </dialog>

      <dialog
        ref={aboutRef}
        className="m-auto w-[min(38rem,calc(100%-1.5rem))] border border-border bg-card p-0 text-foreground backdrop:bg-[#2a241c]/40"
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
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
            <div className="space-y-2 border-t pt-3">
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

      <dialog
        ref={resetRef}
        className="m-auto w-[min(28rem,calc(100%-1.5rem))] border border-border bg-card p-0 text-foreground backdrop:bg-[#2a241c]/40"
      >
        <div className="px-4 py-4">
          <h2 className="font-heading text-lg">{t.resetTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.resetBody}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => resetRef.current?.close()}>
              {t.cancel}
            </Button>
            <Button
              type="button"
              onClick={() => {
                clearProgress();
                setVisited([]);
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

function Compass() {
  return (
    <svg className="journey-compass" viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="28" fill="none" stroke="#6b4a22" strokeWidth="1.4" />
      <circle cx="32" cy="32" r="3" fill="#6b4a22" />
      <path d="M32 8 L36 32 L32 28 L28 32 Z" fill="#8d6b2f" />
      <path d="M32 56 L28 32 L32 36 L36 32 Z" fill="#c4b59a" />
      <path d="M8 32 L32 28 L28 32 L32 36 Z" fill="#c4b59a" />
      <path d="M56 32 L32 36 L36 32 L32 28 Z" fill="#c4b59a" />
    </svg>
  );
}

export function LifeApp() {
  return (
    <I18nProvider>
      <StudyMap />
    </I18nProvider>
  );
}
