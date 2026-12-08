import React from 'react';
import { Sparkles, Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import type { TaskType } from '../types';

interface PromptControlsProps {
  selectedTask: TaskType;
  topic: string;
  isGeneratingPrompt: boolean;
  promptError: string | null;
  onSelectTask: (task: TaskType) => void;
  onTopicChange: (value: string) => void;
  onGeneratePrompt: (e: React.FormEvent) => void;
  onLoadBuiltIn: () => void;
}

export const PromptControls: React.FC<PromptControlsProps> = ({
  selectedTask,
  topic,
  isGeneratingPrompt,
  promptError,
  onSelectTask,
  onTopicChange,
  onGeneratePrompt,
  onLoadBuiltIn,
}) => {
  return (
    <section
      aria-label="Practice task configuration"
      className="rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-4 sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-[#10243E]">
            Choose Writing Task
          </span>
          <div
            role="tablist"
            aria-label="CELPIP Writing Task selection"
            className="inline-flex w-full sm:w-auto rounded-lg bg-[#EFECE4] p-1 border border-[#DCD7CA]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedTask === 'task1'}
              onClick={() => onSelectTask('task1')}
              className={`min-h-[40px] flex-1 sm:flex-initial rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTask === 'task1'
                  ? 'bg-[#0D736B] text-[#FFFFFF]'
                  : 'text-[#10243E] hover:bg-[#FFFFFF]/60'
              }`}
            >
              Task 1: Email (27 min)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedTask === 'task2'}
              onClick={() => onSelectTask('task2')}
              className={`min-h-[40px] flex-1 sm:flex-initial rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTask === 'task2'
                  ? 'bg-[#0D736B] text-[#FFFFFF]'
                  : 'text-[#10243E] hover:bg-[#FFFFFF]/60'
              }`}
            >
              Task 2: Survey (26 min)
            </button>
          </div>
        </div>

        <form
          onSubmit={onGeneratePrompt}
          className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end lg:max-w-2xl"
        >
          <div className="flex-1">
            <label
              htmlFor="topic-input"
              className="mb-1.5 block text-sm font-semibold text-[#10243E]"
            >
              Topic for new question (optional)
            </label>
            <input
              id="topic-input"
              type="text"
              value={topic}
              onChange={(e) => onTopicChange(e.target.value)}
              placeholder={
                selectedTask === 'task1'
                  ? 'e.g., noisy neighbor, billing error, gym membership'
                  : 'e.g., four-day workweek, public transit, park funding'
              }
              className="min-h-[44px] w-full rounded-lg border border-[#DCD7CA] bg-[#F7F5F0] px-3.5 py-2 text-sm text-[#10243E] placeholder:text-[#52657D] focus:border-[#0D736B] focus:bg-[#FFFFFF] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="submit"
              disabled={isGeneratingPrompt}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0D736B] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#095B55] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGeneratingPrompt ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Generate Question</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onLoadBuiltIn}
              disabled={isGeneratingPrompt}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#DCD7CA] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#10243E] hover:border-[#0D736B] hover:text-[#0D736B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-[#0D736B]" aria-hidden="true" />
              <span>Built-in Intercom</span>
            </button>
          </div>
        </form>
      </div>

      {promptError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#F0B4AE] bg-[#FEF3F2] px-4 py-3 text-sm text-[#912018]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{promptError}</span>
        </div>
      )}
    </section>
  );
};
