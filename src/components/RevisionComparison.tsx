import React, { useState, useMemo } from 'react';
import { GitCompare, Columns, AlignLeft, RotateCcw } from 'lucide-react';
import type { DraftRevision } from '../types';
import { computeWordDiff } from '../utils/diff';
import { countWords } from '../utils/wordCount';

interface RevisionComparisonProps {
  currentDraft: string;
  revisions: DraftRevision[];
  onRestoreDraft: (text: string) => void;
}

export const RevisionComparison: React.FC<RevisionComparisonProps> = ({
  currentDraft,
  revisions,
  onRestoreDraft,
}) => {
  const [selectedId, setSelectedId] = useState<string>('');
  const [viewMode, setViewMode] = useState<'diff' | 'side-by-side'>('diff');

  const activeRevision = useMemo(() => {
    if (revisions.length === 0) return null;
    return revisions.find((rev) => rev.id === selectedId) ?? revisions[0];
  }, [revisions, selectedId]);

  const currentWordCount = countWords(currentDraft);

  const diffSegments = useMemo(() => {
    if (!activeRevision) return [];
    return computeWordDiff(activeRevision.text, currentDraft);
  }, [activeRevision, currentDraft]);

  return (
    <section
      id="comparison"
      aria-labelledby="comparison-heading"
      className="rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-[#EFECE4] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <GitCompare className="h-5 w-5 text-[#0D736B]" aria-hidden="true" />
            <h2
              id="comparison-heading"
              className="font-display text-xl font-bold text-[#10243E]"
            >
              Session Revision Comparison
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#3E526A]">
            Compare your current draft against earlier versions saved during this browser session.
          </p>
        </div>

        {activeRevision && (
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Comparison display mode"
              className="inline-flex rounded-lg border border-[#DCD7CA] bg-[#EFECE4] p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode('diff')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'diff'
                    ? 'bg-[#0D736B] text-[#FFFFFF]'
                    : 'text-[#10243E] hover:bg-[#FFFFFF]/60'
                }`}
              >
                <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Highlighted Changes</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('side-by-side')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'side-by-side'
                    ? 'bg-[#0D736B] text-[#FFFFFF]'
                    : 'text-[#10243E] hover:bg-[#FFFFFF]/60'
                }`}
              >
                <Columns className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Side by Side</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {!activeRevision ? (
        <p className="mt-4 text-sm text-[#3E526A]">
          No previous drafts saved yet in this session. Submit a draft for feedback or click{' '}
          <strong className="font-semibold text-[#10243E]">Save Snapshot</strong>{' '}
          to track and compare your revisions as you edit.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="revision-select"
                className="text-xs font-semibold text-[#3E526A]"
              >
                Compare against:
              </label>
              <select
                id="revision-select"
                value={activeRevision.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="min-h-[38px] rounded-lg border border-[#DCD7CA] bg-[#F7F5F0] px-3 py-1.5 text-xs font-semibold text-[#10243E]"
              >
                {revisions.map((rev, index) => (
                  <option key={rev.id} value={rev.id}>
                    Draft #{revisions.length - index} · {rev.savedAt} ({rev.wordCount} words)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#3E526A]">
              <span className="font-mono-metrics">
                Previous: {activeRevision.wordCount} words
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-metrics">
                Current: {currentWordCount} words ({currentWordCount - activeRevision.wordCount >= 0 ? '+' : ''}
                {currentWordCount - activeRevision.wordCount})
              </span>
              <button
                type="button"
                onClick={() => onRestoreDraft(activeRevision.text)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#DCD7CA] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#10243E] hover:border-[#0D736B] hover:text-[#0D736B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#0D736B]" aria-hidden="true" />
                <span>Restore to Editor</span>
              </button>
            </div>
          </div>

          {viewMode === 'diff' ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#3E526A]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-sm bg-[#FEE4E2] border border-[#F0B4AE]" />
                  <span>Removed from previous draft</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-sm bg-[#DDF3EF] border border-[#9CD5CD]" />
                  <span>Added in current draft</span>
                </span>
              </div>

              <div className="rounded-lg border border-[#EFECE4] bg-[#FAF9F6] p-4 text-[15px] leading-relaxed text-[#10243E]">
                {diffSegments.length === 0 ? (
                  <span className="text-[#3E526A]">Both drafts are currently empty.</span>
                ) : (
                  diffSegments.map((seg, idx) => {
                    if (seg.type === 'equal') {
                      return <span key={idx}>{seg.text} </span>;
                    }
                    if (seg.type === 'removed') {
                      return (
                        <del
                          key={idx}
                          className="mx-0.5 rounded bg-[#FEE4E2] px-1 text-[#912018] line-through"
                        >
                          {seg.text}
                        </del>
                      );
                    }
                    return (
                      <ins
                        key={idx}
                        className="mx-0.5 rounded bg-[#DDF3EF] px-1 text-[#0A524C] no-underline font-medium"
                      >
                        {seg.text}
                      </ins>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[#EFECE4] bg-[#FAF9F6] p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#3E526A]">
                  <span>Previous Draft ({activeRevision.savedAt})</span>
                  <span className="font-mono-metrics">{activeRevision.wordCount} words</span>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#10243E]">
                  {activeRevision.text}
                </p>
              </div>

              <div className="rounded-lg border border-[#EFECE4] bg-[#FAF9F6] p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#3E526A]">
                  <span>Current Draft</span>
                  <span className="font-mono-metrics">{currentWordCount} words</span>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#10243E]">
                  {currentDraft.trim() ? currentDraft : 'Editor is currently empty.'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
