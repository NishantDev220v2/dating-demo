"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, X } from "lucide-react";
import { toastApiError, toastError } from "@/lib/toast";
import {
  fetchRandomIceBreakerSet,
  submitIceBreakerAnswers,
} from "@/lib/api/ice-breaker";
import {
  hideIceBreakerModalForSession,
  ICE_BREAKER_QUESTION_COUNT,
  resolveSelectableOptionId,
} from "@/lib/ice-breaker-utils";
import type { IceBreakerQuestion } from "@/lib/ice-breaker-types";

type IceBreakerGameModalProps = {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
};

export default function IceBreakerGameModal({
  open,
  onClose,
  onComplete,
}: IceBreakerGameModalProps) {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [setId, setSetId] = useState("");
  const [setTitle, setSetTitle] = useState("");
  const [questions, setQuestions] = useState<IceBreakerQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const loadSet = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    setIndex(0);
    setAnswers({});
    try {
      const data = await fetchRandomIceBreakerSet();
      setSetId(data._id);
      setSetTitle(data.set ?? "");
      setQuestions((data.questions ?? []).slice(0, ICE_BREAKER_QUESTION_COUNT));
    } catch (e) {
      setQuestions([]);
      setLoadFailed(true);
      toastApiError(e, "Could not load questions. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void loadSet();
  }, [open, loadSet]);

  const current = questions[index];
  const isLast = index + 1 >= questions.length;
  const progressText = questions.length
    ? `Question ${index + 1} / ${questions.length}`
    : "—";

  const progressPercent = questions.length
    ? Math.round(((index + (submitting ? 1 : 0)) / questions.length) * 100)
    : 0;

  const handleSelect = useCallback(
    async (questionId: string, optionReferralId: string) => {
      if (submitting) return;
      if (!questionId || !optionReferralId) {
        toastError("This option is missing an ID. Please retry the game.");
        return;
      }

      const next = { ...answers, [String(questionId)]: String(optionReferralId) };
      setAnswers(next);

      if (!isLast) {
        setIndex((i) => i + 1);
        return;
      }

      if (!setId) {
        toastError("Missing game set from server. Please retry.");
        return;
      }

      setSubmitting(true);
      try {
        await submitIceBreakerAnswers({
          setId,
          questions: Object.entries(next).map(([qid, oid]) => ({
            questionId: qid,
            optionReferralId: oid,
          })),
        });
        hideIceBreakerModalForSession();
        onComplete();
      } catch (e) {
        toastApiError(e, "Could not submit answers. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
    [answers, isLast, onComplete, setId, submitting],
  );

  const optionButtons = useMemo(() => {
    if (!current) return null;
    return current.options.map((opt) => {
      const optionId = resolveSelectableOptionId(opt);
      return (
        <button
          key={opt._id}
          type="button"
          disabled={submitting || !optionId}
          onClick={() => void handleSelect(String(current._id), optionId)}
          className="relative z-10 w-full rounded-2xl border border-outline bg-surface-alt/80 px-4 py-3.5 text-left text-sm font-semibold text-text-primary shadow-2xs transition-all hover:border-primary-rose/50 hover:bg-primary-rose/10 hover:text-primary-rose active:scale-[0.99] disabled:opacity-50"
        >
          {opt.option}
        </button>
      );
    });
  }, [current, handleSelect, submitting]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[160] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="icebreaker-game-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-overlay backdrop-blur-sm"
        aria-label="Close game"
        disabled={submitting}
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[min(90dvh,640px)] w-full max-w-md flex-col overflow-hidden rounded-[28px] border border-border bg-surface shadow-[0_24px_60px_-16px_rgba(34,24,20,0.3)] animate-in zoom-in-95 fade-in duration-200">
        <div className="shrink-0 border-b border-border px-5 py-4 pr-14">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-outline/70 bg-surface-alt text-text-secondary transition-colors hover:bg-primary-rose/10 hover:text-primary-rose disabled:opacity-50"
            aria-label="Close"
          >
            <X size={18} />
          </button>
          <p className="text-[10px] font-bold uppercase tracking-widest text-primary-rose">
            Get to Know Yourself
          </p>
          <h2
            id="icebreaker-game-title"
            className="mt-0.5 font-display text-xl font-semibold tracking-tight text-text-primary"
          >
            {setTitle || "Ice Breaker"}
          </h2>
          {!loading && questions.length > 0 ? (
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-bold text-text-secondary">
                  {progressText}
                </span>
                <span className="text-xs font-black text-primary-rose">
                  {progressPercent}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-alt">
                <div
                  className="h-full rounded-full bg-brand-gradient transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="thin-scrollbar flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary-rose" />
              <p className="text-sm font-medium text-text-secondary">
                Loading questions…
              </p>
            </div>
          ) : submitting ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary-rose" />
              <p className="text-sm font-medium text-text-secondary">
                Saving your answers…
              </p>
            </div>
          ) : loadFailed && questions.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-text-secondary">
                Could not load questions.
              </p>
              <button
                type="button"
                onClick={() => void loadSet()}
                className="mt-5 rounded-full bg-brand-gradient px-6 py-2.5 text-xs font-black text-white"
              >
                Retry
              </button>
            </div>
          ) : current ? (
            <>
              <h3 className="font-display text-2xl font-semibold leading-snug text-text-primary">
                {current.question}
              </h3>
              <div className="mt-5 flex flex-col gap-2.5">{optionButtons}</div>
            </>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-text-secondary">
                No question available.
              </p>
              <button
                type="button"
                onClick={() => void loadSet()}
                className="mt-5 rounded-full bg-brand-gradient px-6 py-2.5 text-xs font-black text-white"
              >
                Try again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
