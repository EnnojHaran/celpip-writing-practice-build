import React from 'react';
import { FileText, Loader2, AlertCircle, Check, EyeOff } from 'lucide-react';
import type { ModelAnswerResult } from '../types';
import { countWords } from '../utils/wordCount';

interface ModelAnswerSectionProps {
  modelAnswer: ModelAnswerResult | null;
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  onRequestModelAnswer: () => void;
  onHideModelAnswer: () => void;
}

export const ModelAnswerSection: React.FC<ModelAnswerSectionProps> = ({
  modelAnswer,
  isOpen,
  isLoading,
  error,
  onRequestModelAnswer,
  onHideModelAnswer,
}) => {
  const deterministicCount = modelAnswer ? countWords(modelAnswer.modelAnswer) : 0;

  return (
    <section
      id="model-answer"
      aria-labelledby="model-answer-heading"
      className="rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#0D736B]" aria-hidden="true" />
            <h2
              id="model-answer-heading"
              className="font-display text-xl font-bold text-[#10243E]"
            >
              Sample Model Answer (On Demand)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#3E526A]">
            View an example response tailored to the active prompt after drafting your own answer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isOpen || !modelAnswer ? (
            <button
              type="button"
              onClick={onRequestModelAnswer}
              disabled={isLoading}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0D736B] px-4 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#095B55] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Generating Sample...</span>
                </>
              ) : (
                <span>Show Model Answer</span>
              )}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onRequestModelAnswer}
                disabled={isLoading}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#0D736B] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0D736B] hover:bg-[#E6F4F2] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isLoading ? 'Refreshing...' : 'Generate Another Sample'}
              </button>
              <button
                type="button"
                onClick={onHideModelAnswer}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#DCD7CA] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#3E526A] hover:text-[#10243E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide</span>
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#F0B4AE] bg-[#FEF3F2] px-4 py-3 text-sm text-[#912018]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isOpen && modelAnswer && (
        <div className="mt-4 space-y-4 border-t border-[#EFECE4] pt-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#3E526A]">
            <span className="font-mono-metrics text-[#10243E]">
              Exact count: {deterministicCount} words
            </span>
            <span aria-hidden="true">·</span>
            <span>{modelAnswer.estimatedWordCountLabel}</span>
          </div>

          <div className="rounded-lg border border-[#EFECE4] bg-[#FAF9F6] p-4 sm:p-5 text-[15px] leading-relaxed text-[#10243E] whitespace-pre-line">
            {modelAnswer.modelAnswer}
          </div>

          {modelAnswer.keyHighlights.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-[#10243E]">
                Why this sample works well
              </h3>
              <ul className="mt-2 space-y-1.5">
                {modelAnswer.keyHighlights.map((note, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-[#3E526A]"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#0D736B]"
                      aria-hidden="true"
                    />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
