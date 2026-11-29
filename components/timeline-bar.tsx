"use client";

import { Button } from "@/components/ui/button";
import { eventField } from "@/lib/events";
import { useI18n } from "@/lib/i18n";
import type { GospelEvent } from "@/lib/types";

type TimelineBarProps = {
  events: GospelEvent[];
  selected: GospelEvent;
  onSelect: (id: number) => void;
  disabled?: boolean;
};

export function TimelineBar({ events, selected, onSelect, disabled = false }: TimelineBarProps) {
  const { locale, t } = useI18n();
  const total = events.length;
  const title = eventField(selected, "title", locale);
  const atStart = selected.id <= events[0]?.id;
  const atEnd = selected.id >= events[events.length - 1]?.id;

  const step = (direction: -1 | 1) => {
    const index = events.findIndex((event) => event.id === selected.id);
    const next = events[index + direction];
    if (next) onSelect(next.id);
  };

  return (
    <div className="border-t bg-card px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-5xl items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 shrink-0 px-3"
          onClick={() => step(-1)}
          disabled={disabled || atStart}
        >
          {t.previous}
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate text-sm">
              <span className="font-medium tabular-nums">
                {selected.id}/{total}
              </span>
              <span className="text-muted-foreground"> · {title}</span>
            </p>
            <p className="sr-only">{t.progressLabel.replace("{current}", String(selected.id)).replace("{total}", String(total))}</p>
          </div>
          <label className="mt-1 block">
            <span className="sr-only">{t.order}</span>
            <input
              type="range"
              min={events[0]?.id ?? 1}
              max={events[events.length - 1]?.id ?? total}
              step={1}
              value={selected.id}
              disabled={disabled}
              onChange={(change) => onSelect(Number(change.target.value))}
              className="h-2 w-full cursor-pointer accent-[#2f3b2e]"
            />
          </label>
        </div>
        <Button type="button" className="h-11 shrink-0 px-3" onClick={() => step(1)} disabled={disabled || atEnd}>
          {t.next}
        </Button>
      </div>
      <p className="mx-auto mt-1 hidden max-w-5xl text-center text-[11px] text-muted-foreground md:block">{t.keyboard}</p>
    </div>
  );
}
