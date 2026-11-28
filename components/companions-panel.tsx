"use client";

import { useState } from "react";
import { AngelMark, Bust } from "@/features/sprites";
import { companyAt, type Presence } from "@/lib/company";
import { useI18n } from "@/lib/i18n";
import { cn } from "cn";

function textMap(value: object): Record<string, string> {
  return value as Record<string, string>;
}

function presenceLabel(
  presence: Presence,
  labels: { notYet: string; calledQuiet: string; namedHere: string; inGroup: string; withdrawn: string },
): string {
  if (presence === "future") return labels.notYet;
  if (presence === "named") return labels.namedHere;
  if (presence === "group") return labels.inGroup;
  if (presence === "withdrawn") return labels.withdrawn;
  return labels.calledQuiet;
}

type CardProps = {
  name: string;
  presence: Presence | "present" | "unnamed";
  label: string;
  note?: string | null;
  mark?: "person" | "angel";
  wide?: boolean;
};

function CompanyCard({ name, presence, label, note, mark = "person", wide = false }: CardProps) {
  return (
    <li data-presence={presence} className={cn("company-card", wide && "company-card-wide")}>
      <span className="medallion">{mark === "angel" ? <AngelMark /> : <Bust />}</span>
      <span className="min-w-0 text-left">
        <span className="name">{name}</span>
        <span className="state">{label}</span>
        {note ? <span className="note">{note}</span> : null}
      </span>
    </li>
  );
}

export function CompanionsPanel({ eventId }: { eventId: number }) {
  const { t } = useI18n();
  const company = companyAt(eventId);
  const people = textMap(t.people);
  const notes = textMap(t.peopleNotes);
  const scenes = textMap(t.sceneNotes);
  const angels = textMap(t.angelNotes);
  const [guideOpen, setGuideOpen] = useState(false);
  const labels = {
    notYet: t.notYet,
    calledQuiet: t.calledQuiet,
    namedHere: t.namedHere,
    inGroup: t.inGroup,
    withdrawn: t.withdrawn,
  };

  return (
    <section className="px-4 py-3" aria-labelledby="company-heading">
      <h2 id="company-heading" className="font-heading text-lg leading-tight">
        {company.sceneTitle ? t.companionsTitleScene : t.companionsTitle}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#4a3c2e]">{scenes[String(eventId)]}</p>

      {company.mary === "present" || company.joseph !== "hidden" ? (
        <ul className="mt-3 grid grid-cols-3 gap-1.5">
          {company.mary === "present" ? (
            <CompanyCard name={people.mary} presence="present" label={t.presentHere} />
          ) : null}
          {company.joseph === "present" ? (
            <CompanyCard name={people.joseph} presence="present" label={t.presentHere} />
          ) : null}
          {company.joseph === "unnamed" ? (
            <CompanyCard name={people.joseph} presence="unnamed" label={t.josephUnnamed} />
          ) : null}
        </ul>
      ) : null}

      {company.angel ? (
        <div className="mt-2 flex items-start gap-2 rounded-md border border-[#e0c98a] bg-[#f6e7c4] px-2.5 py-2">
          <AngelMark className="mt-0.5 size-6 shrink-0 text-[#8d6b2f]" />
          <p className="text-sm leading-snug">{angels[String(eventId)]}</p>
        </div>
      ) : null}

      {company.beloved ? (
        <ul className="mt-2">
          <CompanyCard
            wide
            name={people.beloved}
            presence="named"
            label={t.namedHere}
            note={notes.beloved}
          />
        </ul>
      ) : null}

      <h3 className="mt-4 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{t.companyTitle}</h3>
      <ul className="mt-2 grid grid-cols-3 gap-1.5">
        {company.apostles.map((apostle) => (
          <CompanyCard
            key={apostle.id}
            name={people[apostle.id] ?? apostle.id}
            presence={apostle.presence}
            label={presenceLabel(apostle.presence, labels)}
            note={apostle.nameNote ? notes[apostle.nameNote] : null}
          />
        ))}
      </ul>

      <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
        {company.showJosephAfter ? <li>{t.josephAfter}</li> : null}
        {company.joseph === "unnamed" ? <li>{t.josephMagi}</li> : null}
        {company.showUnnamedDisciple ? <li>{t.unnamedDisciple}</li> : null}
        {company.showGroupNote ? <li>{t.groupNote}</li> : null}
        {company.showJudasNote ? <li>{t.judasNote}</li> : null}
        {company.showThomasNote ? <li>{t.thomasNote}</li> : null}
        {company.anyFuture ? <li>{t.notClaimedPresent}</li> : null}
      </ul>

      <button
        type="button"
        className="mt-3 text-left text-xs underline decoration-[#d9d0c0] underline-offset-4"
        aria-expanded={guideOpen}
        onClick={() => setGuideOpen((open) => !open)}
      >
        {t.readingGuideTitle}
      </button>
      {guideOpen ? (
        <div className="mt-2 space-y-2 text-xs leading-relaxed text-muted-foreground">
          {t.readingGuide.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      ) : null}
    </section>
  );
}
