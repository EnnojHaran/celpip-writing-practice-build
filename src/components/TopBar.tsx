import React from 'react';
import { RotateCcw } from 'lucide-react';

interface TopBarProps {
  onLoadBuiltIn: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onLoadBuiltIn }) => {
  return (
    <header className="border-b border-[#DCD7CA] bg-[#FFFFFF]">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
        <a
          href="#workspace"
          className="font-display text-lg font-bold tracking-tight text-[#10243E] whitespace-nowrap shrink-0 sm:text-xl"
        >
          CELPIP Writing Practice Assistant
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#3E526A]"
        >
          <a
            href="#workspace"
            className="hover:text-[#10243E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Workspace
          </a>
          <a
            href="#feedback"
            className="hover:text-[#10243E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Feedback
          </a>
          <a
            href="#comparison"
            className="hover:text-[#10243E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Compare Drafts
          </a>
          <a
            href="#model-answer"
            className="hover:text-[#10243E] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Model Answer
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onLoadBuiltIn}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#DCD7CA] bg-[#F7F5F0] px-4 py-2 text-sm font-semibold text-[#10243E] hover:border-[#0D736B] hover:text-[#0D736B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-[#0D736B]" aria-hidden="true" />
            <span>Intercom Example</span>
          </button>
        </div>
      </div>
    </header>
  );
};
