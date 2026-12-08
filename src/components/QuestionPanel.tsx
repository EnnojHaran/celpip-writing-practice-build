import React from 'react';
import { Mail, ClipboardList, Info } from 'lucide-react';
import type { PracticePrompt } from '../types';

interface QuestionPanelProps {
  prompt: PracticePrompt;
}

export const QuestionPanel: React.FC<QuestionPanelProps> = ({ prompt }) => {
  const isTask1 = prompt.taskType === 'task1';

  return (
    <aside
      aria-labelledby="prompt-heading"
      className="rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-5 sm:p-6 lg:sticky lg:top-6"
    >
      <div className="flex items-center gap-2 text-xs font-semibold text-[#3E526A]">
        {isTask1 ? (
          <Mail className="h-4 w-4 text-[#0D736B]" aria-hidden="true" />
        ) : (
          <ClipboardList className="h-4 w-4 text-[#0D736B]" aria-hidden="true" />
        )}
        <span>{isTask1 ? 'Task 1 · Email' : 'Task 2 · Survey Response'}</span>
        <span aria-hidden="true">·</span>
        <span>{prompt.source === 'built-in' ? 'Built-in Example' : 'Generated Practice Question'}</span>
      </div>

      <h2
        id="prompt-heading"
        className="mt-2.5 font-display text-xl font-bold text-[#10243E] sm:text-2xl [text-wrap:balance]"
      >
        {prompt.title}
      </h2>

      {prompt.formatNote && (
        <div
          role="note"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#B2DDD8] bg-[#E6F4F2] p-3.5 text-sm text-[#0A524C]"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">{prompt.formatNote}</p>
        </div>
      )}

      {isTask1 && prompt.recipient && (
        <div className="mt-4 rounded-lg border border-[#DCD7CA] bg-[#F7F5F0] px-3.5 py-2.5 text-sm text-[#10243E]">
          <span className="font-semibold text-[#3E526A]">Recipient: </span>
          <span className="font-semibold">{prompt.recipient}</span>
        </div>
      )}

      <p className="mt-4 text-[15px] leading-relaxed text-[#10243E]">
        {prompt.scenario}
      </p>

      <div className="mt-5 border-t border-[#EFECE4] pt-4">
        <h3 className="text-sm font-bold text-[#10243E]">
          {isTask1 ? 'Three things to address in your email:' : 'Choose one option and explain why:'}
        </h3>

        <ol className="mt-3 space-y-2.5">
          {prompt.items.map((item, index) => (
            <li
              key={`${prompt.id}-item-${index}`}
              className="flex items-start gap-3 rounded-lg border border-[#EFECE4] bg-[#FAF9F6] p-3 text-sm leading-relaxed text-[#10243E]"
            >
              <span className="font-mono-metrics flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#E6F4F2] text-xs font-bold text-[#0A524C]">
                {isTask1 ? `${index + 1}` : index === 0 ? 'A' : 'B'}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </div>

      <p className="mt-5 border-t border-[#EFECE4] pt-4 text-sm font-medium text-[#3E526A]">
        {prompt.instruction}
      </p>
    </aside>
  );
};
