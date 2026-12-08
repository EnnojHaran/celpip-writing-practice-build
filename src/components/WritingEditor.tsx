import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Send,
  Loader2,
  BookmarkPlus,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import type { TaskType } from '../types';
import { countWords, formatCountdown, getWordTargetStatus } from '../utils/wordCount';

interface WritingEditorProps {
  taskType: TaskType;
  draft: string;
  secondsLeft: number;
  timerRunning: boolean;
  isSubmittingFeedback: boolean;
  validationError: string | null;
  submitError: string | null;
  snapshotNotice: string | null;
  onDraftChange: (text: string) => void;
  onStartTimer: () => void;
  onPauseTimer: () => void;
  onResetTimer: () => void;
  onSubmitFeedback: () => void;
  onSaveSnapshot: () => void;
  onClearDraft: () => void;
}

export const WritingEditor: React.FC<WritingEditorProps> = ({
  taskType,
  draft,
  secondsLeft,
  timerRunning,
  isSubmittingFeedback,
  validationError,
  submitError,
  snapshotNotice,
  onDraftChange,
  onStartTimer,
  onPauseTimer,
  onResetTimer,
  onSubmitFeedback,
  onSaveSnapshot,
  onClearDraft,
}) => {
  const wordCount = countWords(draft);
  const targetInfo = getWordTargetStatus(wordCount);
  const defaultMinutes = taskType === 'task1' ? 27 : 26;
  const isTimeUp = secondsLeft === 0;

  return (
    <section
      aria-labelledby="editor-heading"
      className="flex flex-col rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-[#EFECE4] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="editor-heading"
            className="font-display text-xl font-bold text-[#10243E]"
          >
            Your Writing Draft
          </h2>
          <p className="mt-0.5 text-xs text-[#3E526A]">
            {taskType === 'task1'
              ? 'Write a clear email response · Recommended length: 150–200 words'
              : 'Write a direct survey response · Recommended length: 150–200 words'}
          </p>
        </div>

        <div
          aria-label="Optional practice countdown timer"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-[#DCD7CA] bg-[#F7F5F0] px-3 py-2"
        >
          <Clock className="h-4 w-4 text-[#0D736B] shrink-0" aria-hidden="true" />
          <div className="flex items-baseline gap-2 pr-1">
            <span
              aria-live="off"
              className={`font-mono-metrics text-base font-semibold ${
                isTimeUp
                  ? 'text-[#B42318]'
                  : secondsLeft <= 120
                    ? 'text-[#9A5B00]'
                    : 'text-[#10243E]'
              }`}
            >
              {formatCountdown(secondsLeft)}
            </span>
            <span className="text-xs font-medium text-[#3E526A] whitespace-nowrap">
              {isTimeUp
                ? 'Time up'
                : timerRunning
                  ? 'Running'
                  : `Paused (${defaultMinutes}m)`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!timerRunning ? (
              <button
                type="button"
                onClick={onStartTimer}
                disabled={isTimeUp}
                aria-label="Start countdown timer"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[#0D736B] px-2.5 py-1 text-xs font-semibold text-[#FFFFFF] hover:bg-[#095B55] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPauseTimer}
                aria-label="Pause countdown timer"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#0D736B] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#0D736B] hover:bg-[#E6F4F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause</span>
              </button>
            )}

            <button
              type="button"
              onClick={onResetTimer}
              aria-label={`Reset countdown timer to ${defaultMinutes} minutes`}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#DCD7CA] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#10243E] hover:border-[#0D736B] hover:text-[#0D736B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="draft-editor" className="sr-only">
          Write your CELPIP response here
        </label>
        <textarea
          id="draft-editor"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          rows={14}
          placeholder={
            taskType === 'task1'
              ? 'Dear Property Manager,\n\nI am writing to inform you about...'
              : 'I strongly prefer Option A because...'
          }
          className="min-h-[330px] w-full resize-y rounded-lg border border-[#DCD7CA] bg-[#FAF9F6] p-4 text-[15px] leading-relaxed text-[#10243E] placeholder:text-[#5D7087] focus:border-[#0D736B] focus:bg-[#FFFFFF] transition-colors"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EFECE4] bg-[#F7F5F0] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span className="font-mono-metrics text-sm font-semibold text-[#10243E]">
            {wordCount} {wordCount === 1 ? 'word' : 'words'}
          </span>
          <span aria-hidden="true" className="text-[#9AA5B4]">·</span>
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              targetInfo.status === 'target'
                ? 'text-[#0B6E4F]'
                : targetInfo.status === 'under' || targetInfo.status === 'over'
                  ? 'text-[#9A5B00]'
                  : 'text-[#3E526A]'
            }`}
          >
            {targetInfo.status === 'target' && (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {(targetInfo.status === 'under' || targetInfo.status === 'over') && (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{targetInfo.label}</span>
          </span>
        </div>

        <span className="text-xs text-[#3E526A]">
          Live deterministic count · Session-only draft
        </span>
      </div>

      {validationError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#F3D094] bg-[#FFF9EB] px-4 py-3 text-sm font-medium text-[#7A4800]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mt-3 flex flex-col gap-2 rounded-lg border border-[#F0B4AE] bg-[#FEF3F2] px-4 py-3 text-sm text-[#912018] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {submitError} Your draft has been preserved.
            </span>
          </div>
          <button
            type="button"
            onClick={onSubmitFeedback}
            disabled={isSubmittingFeedback}
            className="inline-flex min-h-[36px] items-center justify-center rounded-md border border-[#D92D20] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#912018] hover:bg-[#FEE4E2] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry Feedback
          </button>
        </div>
      )}

      {snapshotNotice && (
        <div
          role="status"
          className="mt-3 flex items-center gap-2 rounded-lg border border-[#B2DDD8] bg-[#E6F4F2] px-4 py-2.5 text-xs font-semibold text-[#0A524C]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{snapshotNotice}</span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSubmitFeedback}
            disabled={isSubmittingFeedback}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0D736B] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#095B55] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSubmittingFeedback ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Reviewing Draft...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Get Practice Feedback</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSaveSnapshot}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#DCD7CA] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#10243E] hover:border-[#0D736B] hover:text-[#0D736B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="h-4 w-4 text-[#0D736B]" aria-hidden="true" />
            <span>Save Snapshot</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClearDraft}
          disabled={draft.length === 0}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#DCD7CA] bg-[#FFFFFF] px-3.5 py-2 text-sm font-semibold text-[#3E526A] hover:border-[#B42318] hover:text-[#B42318] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Clear Text</span>
        </button>
      </div>
    </section>
  );
};
