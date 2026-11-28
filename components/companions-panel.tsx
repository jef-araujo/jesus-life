"use client";

import { useState } from "react";
import { AngelMark, Bust } from "@/features/sprites";
import { companyAt, type Presence } from "@/lib/company";
import { useI18n } from "@/lib/i18n";
import { cn } from "cn";

function textMap(value: object): Record<string, string> {
  return value as Record<string, string>;
}

function lit(presence: Presence | "present" | "unnamed"): boolean {
  return presence === "named" || presence === "present" || presence === "called" || presence === "group";
}

type Row = {
  key: string;
  name: string;
  presence: Presence | "present" | "unnamed";
  note?: string | null;
  mark?: "person" | "angel";
};

export function CompanionsPanel({ eventId }: { eventId: number }) {
  const { t } = useI18n();
  const company = companyAt(eventId);
  const people = textMap(t.people);
  const notes = textMap(t.peopleNotes);
  const scenes = textMap(t.sceneNotes);
  const angels = textMap(t.angelNotes);
  const [guideOpen, setGuideOpen] = useState(false);

  const rows: Row[] = [];
  if (company.mary === "present") rows.push({ key: "mary", name: people.mary, presence: "present" });
  if (company.joseph === "present") rows.push({ key: "joseph", name: people.joseph, presence: "present" });
  if (company.joseph === "unnamed") rows.push({ key: "joseph", name: people.joseph, presence: "unnamed" });
  if (company.angel) rows.push({ key: "angel", name: people.angel, presence: "present", note: angels[String(eventId)], mark: "angel" });
  if (company.beloved) {
    rows.push({ key: "beloved", name: people.beloved, presence: "named", note: notes.beloved });
  }
  for (const apostle of company.apostles) {
    rows.push({
      key: apostle.id,
      name: people[apostle.id] ?? apostle.id,
      presence: apostle.presence,
      note: apostle.nameNote ? notes[apostle.nameNote] : null,
    });
  }

  return (
    <section className="company-rail" aria-labelledby="company-heading">
      <h2 id="company-heading" className="company-rail-title">
        {company.sceneTitle ? t.companionsTitleScene : t.companionsTitle}
      </h2>
      <p className="company-rail-scene">{scenes[String(eventId)]}</p>
      <ul className="company-list">
        {rows.map((row) => (
          <li key={row.key} data-presence={row.presence} className={cn("company-row", lit(row.presence) && "is-lit")}>
            <span className="medallion">{row.mark === "angel" ? <AngelMark /> : <Bust />}</span>
            <span className="min-w-0">
              <span className="name">{row.name}</span>
              {row.note ? <span className="note">{row.note}</span> : null}
            </span>
          </li>
        ))}
      </ul>
      <ul className="company-footnotes">
        {company.showJosephAfter ? <li>{t.josephAfter}</li> : null}
        {company.joseph === "unnamed" ? <li>{t.josephMagi}</li> : null}
        {company.showUnnamedDisciple ? <li>{t.unnamedDisciple}</li> : null}
        {company.showGroupNote ? <li>{t.groupNote}</li> : null}
        {company.showJudasNote ? <li>{t.judasNote}</li> : null}
        {company.showThomasNote ? <li>{t.thomasNote}</li> : null}
        {company.anyFuture ? <li>{t.notClaimedPresent}</li> : null}
      </ul>
      <button type="button" className="company-guide" aria-expanded={guideOpen} onClick={() => setGuideOpen((open) => !open)}>
        {t.readingGuideTitle}
      </button>
      {guideOpen ? (
        <div className="company-guide-body">
          {t.readingGuide.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      ) : null}
    </section>
  );
}
