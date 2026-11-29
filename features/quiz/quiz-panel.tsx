"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  buildRound,
  poolFor,
  revealedEventId,
  shuffledOrder,
  type QuizMode,
  type QuizQuestion,
  type QuizScope,
} from "@/features/quiz";
import { eventField } from "@/lib/events";
import { useI18n } from "@/lib/i18n";
import { bibleGatewayUrl } from "@/lib/scripture";
import type { GospelEvent } from "@/lib/types";
import { cn } from "cn";

type Score = { correct: number; answered: number };

type QuizPanelProps = {
  events: GospelEvent[];
  visited: number[];
  score: Score;
  canAdvance: boolean;
  onScore: (score: Score) => void;
  onCorrect: () => void;
  onWrong: (eventId: number) => void;
  onFollow: () => void;
  onClose: () => void;
  /** The event the question is about, so the footer is not the journey space. */
  onFocus: (eventId: number | null) => void;
};

type Phase =
  | { step: "setup" }
  | {
      step: "ask";
      mode: QuizMode;
      questions: QuizQuestion[];
      index: number;
      order: number[];
      verdict: "right" | "wrong" | null;
      moved: boolean;
      picked: string | null;
      roundCorrect: number;
    }
  | { step: "done"; roundCorrect: number; roundTotal: number };

export function QuizPanel({
  events,
  visited,
  score,
  canAdvance,
  onScore,
  onCorrect,
  onWrong,
  onFollow,
  onClose,
  onFocus,
}: QuizPanelProps) {
  const { locale, t } = useI18n();
  const [mode, setMode] = useState<QuizMode>("place");
  const [scope, setScope] = useState<QuizScope>("opened");
  const [phase, setPhase] = useState<Phase>({ step: "setup" });
  const byId = useMemo(() => new Map(events.map((event) => [event.id, event])), [events]);
  const opened = poolFor(events, visited, "opened");

  useEffect(() => {
    if (phase.step !== "ask") {
      onFocus(null);
      return;
    }
    const question = phase.questions[phase.index];
    if (!question) {
      onFocus(null);
      return;
    }
    onFocus(question.kind === "order-four" ? (question.correctIds[0] ?? null) : question.eventId);
    document.getElementById("quiz-ask")?.scrollIntoView({ block: "start" });
  }, [onFocus, phase]);

  const start = () => {
    const pool = poolFor(events, visited, scope);
    const questions = buildRound(events, pool, mode);
    if (questions.length === 0) return;
    const first = questions[0];
    setPhase({
      step: "ask",
      mode,
      questions,
      index: 0,
      order: first?.kind === "order-four" ? shuffledOrder(first.correctIds) : [],
      verdict: null,
      moved: false,
      picked: null,
      roundCorrect: 0,
    });
  };

  const titleOf = (id: number) => {
    const event = byId.get(id);
    return event ? eventField(event, "title", locale) : String(id);
  };

  const finishAnswer = (right: boolean, question: QuizQuestion, roundCorrect: number) => {
    const nextScore = {
      correct: score.correct + (right ? 1 : 0),
      answered: score.answered + 1,
    };
    onScore(nextScore);
    if (right) onCorrect();
    else onWrong(revealedEventId(question));
    return roundCorrect + (right ? 1 : 0);
  };

  const answerChoice = (picked: string, correct: string) => {
    if (phase.step !== "ask" || phase.verdict) return;
    const question = phase.questions[phase.index];
    if (!question) return;
    const right = picked === correct;
    const moved = right && canAdvance;
    const roundCorrect = finishAnswer(right, question, phase.roundCorrect);
    setPhase({ ...phase, verdict: right ? "right" : "wrong", moved, picked, roundCorrect });
  };

  const answerOrder = () => {
    if (phase.step !== "ask" || phase.verdict) return;
    const question = phase.questions[phase.index];
    if (!question || question.kind !== "order-four") return;
    const right = phase.order.join("-") === question.correctIds.join("-");
    const moved = right && canAdvance;
    const roundCorrect = finishAnswer(right, question, phase.roundCorrect);
    setPhase({ ...phase, verdict: right ? "right" : "wrong", moved, picked: phase.order.join("-"), roundCorrect });
  };

  const continueRound = () => {
    if (phase.step !== "ask") return;
    if (phase.verdict === "wrong") onFollow();
    const nextIndex = phase.index + 1;
    if (nextIndex >= phase.questions.length) {
      setPhase({ step: "done", roundCorrect: phase.roundCorrect, roundTotal: phase.questions.length });
      return;
    }
    const next = phase.questions[nextIndex];
    setPhase({
      ...phase,
      index: nextIndex,
      order: next?.kind === "order-four" ? shuffledOrder(next.correctIds) : [],
      verdict: null,
      moved: false,
      picked: null,
    });
  };

  const move = (index: number, direction: -1 | 1) => {
    if (phase.step !== "ask" || phase.verdict) return;
    const target = index + direction;
    if (target < 0 || target >= phase.order.length) return;
    const order = [...phase.order];
    const current = order[index];
    const other = order[target];
    if (current === undefined || other === undefined) return;
    order[index] = other;
    order[target] = current;
    setPhase({ ...phase, order });
  };

  return (
    <section className="quiz-sheet" aria-labelledby="quiz-heading">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="quiz-heading" className="font-heading text-2xl leading-tight">
            {t.quizTitle}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#5c4a38]">{t.quizLead}</p>
        </div>
        <Button type="button" variant="ghost" className="shrink-0" onClick={onClose}>
          {t.quizBack}
        </Button>
      </div>
      <p className="mt-3 text-sm text-[#5c4a38]">
        {t.quizLifetime.replace("{correct}", String(score.correct)).replace("{answered}", String(score.answered))}
      </p>

      {phase.step === "setup" ? (
        <div className="mt-4 space-y-4">
          <fieldset>
            <legend className="text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">{t.quizModes}</legend>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <ModeButton current={mode} value="place" label={t.quizModePlace} onPick={setMode} />
              <ModeButton current={mode} value="order" label={t.quizModeOrder} onPick={setMode} />
              <ModeButton current={mode} value="account" label={t.quizModeAccount} onPick={setMode} />
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">{t.quizScopeLabel}</legend>
            <div className="mt-2 grid gap-1.5">
              <ScopeButton
                current={scope}
                value="opened"
                label={t.quizScopeOpened.replace("{count}", String(opened.length))}
                disabled={opened.length === 0}
                onPick={setScope}
              />
              <ScopeButton current={scope} value="all" label={t.quizScopeAll} onPick={setScope} />
            </div>
          </fieldset>
          {opened.length === 0 ? <p className="text-sm leading-relaxed text-[#5c4a38]">{t.quizEmpty}</p> : null}
          <Button type="button" className="h-11 w-full" onClick={start} disabled={scope === "opened" && opened.length === 0}>
            {t.quizStart}
          </Button>
        </div>
      ) : null}

      {phase.step === "ask" ? (
        <QuestionView
          phase={phase}
          byId={byId}
          titleOf={titleOf}
          onChoice={answerChoice}
          onOrder={answerOrder}
          onMove={move}
          onContinue={continueRound}
        />
      ) : null}

      {phase.step === "done" ? (
        <div className="mt-4 space-y-3">
          <p className="font-heading text-xl">
            {t.quizRoundScore
              .replace("{correct}", String(phase.roundCorrect))
              .replace("{total}", String(phase.roundTotal))}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-10" onClick={() => setPhase({ step: "setup" })}>
              {t.quizAnother}
            </Button>
            <Button type="button" variant="outline" className="h-10" onClick={onClose}>
              {t.quizBack}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ModeButton({
  current,
  value,
  label,
  onPick,
}: {
  current: QuizMode;
  value: QuizMode;
  label: string;
  onPick: (mode: QuizMode) => void;
}) {
  const selected = current === value;
  return (
    <button type="button" className={cn("quiz-mode", selected && "quiz-mode-on")} aria-pressed={selected} onClick={() => onPick(value)}>
      {label}
    </button>
  );
}

function ScopeButton({
  current,
  value,
  label,
  disabled = false,
  onPick,
}: {
  current: QuizScope;
  value: QuizScope;
  label: string;
  disabled?: boolean;
  onPick: (scope: QuizScope) => void;
}) {
  const selected = current === value;
  return (
    <button
      type="button"
      className={cn("quiz-mode text-left", selected && "quiz-mode-on")}
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onPick(value)}
    >
      {label}
    </button>
  );
}

function QuestionView({
  phase,
  byId,
  titleOf,
  onChoice,
  onOrder,
  onMove,
  onContinue,
}: {
  phase: Extract<Phase, { step: "ask" }>;
  byId: Map<number, GospelEvent>;
  titleOf: (id: number) => string;
  onChoice: (picked: string, correct: string) => void;
  onOrder: () => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onContinue: () => void;
}) {
  const { locale, t } = useI18n();
  const question = phase.questions[phase.index];
  if (!question) return null;
  const anchorId = question.kind === "order-four" ? null : question.eventId;
  const anchor = anchorId != null ? byId.get(anchorId) : undefined;
  const revealed = byId.get(revealedEventId(question));

  return (
    <div className="mt-4" id="quiz-ask">
      <p className="text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">
        {t.quizQuestion
          .replace("{n}", String(phase.index + 1))
          .replace("{total}", String(phase.questions.length))}
      </p>

      {question.kind === "place" && anchor ? (
        <>
          <h3 className="mt-2 font-heading text-xl leading-snug">{eventField(anchor, "title", locale)}</h3>
          <p className="mt-2 text-sm leading-relaxed">{t.quizPlacePrompt}</p>
          {question.caution ? <p className="mt-2 text-sm leading-relaxed text-[#6a4324]">{t.quizPlaceCaution}</p> : null}
          <ul className="mt-3 space-y-2">
            {question.choices.map((choice) => (
              <li key={choice}>
                <ChoiceButton
                  label={choice}
                  selected={phase.picked === choice}
                  correct={phase.verdict != null && choice === question.correct}
                  wrong={phase.verdict === "wrong" && phase.picked === choice && choice !== question.correct}
                  disabled={phase.verdict != null}
                  onClick={() => onChoice(choice, question.correct)}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {question.kind === "order-neighbor" && anchor ? (
        <>
          <h3 className="mt-2 font-heading text-xl leading-snug">{eventField(anchor, "title", locale)}</h3>
          <p className="mt-2 text-sm leading-relaxed">
            {question.direction === "next" ? t.quizOrderNext : t.quizOrderPrev}
          </p>
          <ul className="mt-3 space-y-2">
            {question.choiceIds.map((id) => (
              <li key={id}>
                <ChoiceButton
                  label={titleOf(id)}
                  selected={phase.picked === String(id)}
                  correct={phase.verdict != null && id === question.correctId}
                  wrong={phase.verdict === "wrong" && phase.picked === String(id) && id !== question.correctId}
                  disabled={phase.verdict != null}
                  onClick={() => onChoice(String(id), String(question.correctId))}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {question.kind === "order-four" ? (
        <>
          <p className="mt-2 text-sm leading-relaxed">{t.quizOrderFour}</p>
          <ol className="mt-3 space-y-2">
            {phase.order.map((id, index) => (
              <li key={id} className="quiz-order-row">
                <span className="quiz-order-num">{index + 1}</span>
                <span className="min-w-0 flex-1 text-sm leading-snug">{titleOf(id)}</span>
                <span className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    className="quiz-nudge"
                    aria-label={t.quizOrderUp}
                    disabled={phase.verdict != null || index === 0}
                    onClick={() => onMove(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="quiz-nudge"
                    aria-label={t.quizOrderDown}
                    disabled={phase.verdict != null || index === phase.order.length - 1}
                    onClick={() => onMove(index, 1)}
                  >
                    ↓
                  </button>
                </span>
              </li>
            ))}
          </ol>
          {phase.verdict == null ? (
            <Button type="button" className="mt-3 h-10 w-full" onClick={onOrder}>
              {t.quizOrderConfirm}
            </Button>
          ) : null}
          {phase.verdict != null ? (
            <ol className="mt-3 space-y-1 text-sm leading-snug">
              {question.correctIds.map((id, index) => (
                <li key={id}>
                  <span className="mr-2 tabular-nums text-[#6a5844]">{index + 1}.</span>
                  {titleOf(id)}
                </li>
              ))}
            </ol>
          ) : null}
        </>
      ) : null}

      {question.kind === "account-summary" && anchor ? (
        <>
          <p className="mt-2 text-sm leading-relaxed">{t.quizAccountSummary}</p>
          <blockquote className="quiz-quote">{eventField(anchor, "summary", locale)}</blockquote>
          <ul className="mt-3 space-y-2">
            {question.choiceIds.map((id) => (
              <li key={id}>
                <ChoiceButton
                  label={titleOf(id)}
                  selected={phase.picked === String(id)}
                  correct={phase.verdict != null && id === question.eventId}
                  wrong={phase.verdict === "wrong" && phase.picked === String(id) && id !== question.eventId}
                  disabled={phase.verdict != null}
                  onClick={() => onChoice(String(id), String(question.eventId))}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {question.kind === "account-scripture" && anchor ? (
        <>
          <p className="mt-2 text-sm leading-relaxed">{t.quizAccountScripture}</p>
          <blockquote className="quiz-quote">{anchor.scripture[question.scriptureIndex]?.display}</blockquote>
          <ul className="mt-3 space-y-2">
            {question.choiceIds.map((id) => (
              <li key={id}>
                <ChoiceButton
                  label={titleOf(id)}
                  selected={phase.picked === String(id)}
                  correct={phase.verdict != null && id === question.eventId}
                  wrong={phase.verdict === "wrong" && phase.picked === String(id) && id !== question.eventId}
                  disabled={phase.verdict != null}
                  onClick={() => onChoice(String(id), String(question.eventId))}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {phase.verdict ? (
        <div className="mt-4 space-y-3">
          <p className={cn("text-sm leading-relaxed", phase.verdict === "right" ? "text-[#2f3b2e]" : "text-[#6e2c28]")}>
            {phase.verdict === "right" ? (phase.moved ? t.quizCorrect : t.quizCorrectEnd) : t.quizWrong}
          </p>
          {phase.verdict === "wrong" && revealed ? (
            <div className="quiz-reveal">
              <p className="font-heading text-lg leading-snug">{eventField(revealed, "title", locale)}</p>
              <p className="mt-1 text-sm leading-snug text-[#5c4a38]">{eventField(revealed, "place", locale)}</p>
              <h4 className="mt-3 text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">{t.summary}</h4>
              <p className="mt-1 text-sm leading-relaxed">{eventField(revealed, "summary", locale)}</p>
              <h4 className="mt-3 text-[11px] tracking-[0.14em] text-[#6a5844] uppercase">{t.scripture}</h4>
              <ul className="mt-1 space-y-1">
                {revealed.scripture.map((reference) => (
                  <li key={`${reference.display}-${reference.gateway}`}>
                    <a
                      href={bibleGatewayUrl(reference, locale)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm underline decoration-[#d9d0c0] underline-offset-4"
                    >
                      {reference.display}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <Button type="button" className="h-10 w-full" onClick={onContinue}>
            {phase.index + 1 >= phase.questions.length ? t.quizRoundEnd : t.quizContinue}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ChoiceButton({
  label,
  selected,
  correct,
  wrong,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  correct: boolean;
  wrong: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "quiz-choice",
        selected && "quiz-choice-selected",
        correct && "quiz-choice-right",
        wrong && "quiz-choice-wrong",
      )}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
