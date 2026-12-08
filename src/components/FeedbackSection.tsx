import React, { useState } from 'react';
import {
  Layers,
  BookOpen,
  Eye,
  CheckSquare,
  Check,
  ArrowRight,
  MessageSquare,
  Loader2,
  AlertCircle,
  Info,
} from 'lucide-react';
import type { FeedbackCategory, FeedbackResult } from '../types';

interface FeedbackSectionProps {
  feedback: FeedbackResult | null;
  isSubmittingFeedback: boolean;
  onAskAssistant: (question: string) => Promise<string>;
}

interface CardMeta {
  key: keyof FeedbackResult['categories'];
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}

const CARD_CONFIGS: CardMeta[] = [
  {
    key: 'contentCoherence',
    title: 'Content/Coherence',
    subtitle: 'Idea development, logic, and paragraph transitions',
    icon: <Layers className="h-5 w-5 text-[#0D736B]" aria-hidden="true" />,
  },
  {
    key: 'vocabulary',
    title: 'Vocabulary',
    subtitle: 'Word precision, variety, and natural phrasing',
    icon: <BookOpen className="h-5 w-5 text-[#0D736B]" aria-hidden="true" />,
  },
  {
    key: 'readability',
    title: 'Readability',
    subtitle: 'Sentence clarity, grammar control, and punctuation',
    icon: <Eye className="h-5 w-5 text-[#0D736B]" aria-hidden="true" />,
  },
  {
    key: 'taskFulfillment',
    title: 'Task Fulfillment',
    subtitle: 'Tone, completeness, and prompt alignment',
    icon: <CheckSquare className="h-5 w-5 text-[#0D736B]" aria-hidden="true" />,
  },
];

const FeedbackCard: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  data: FeedbackCategory;
}> = ({ title, subtitle, icon, data }) => {
  return (
    <article className="flex flex-col rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-5">
      <div className="flex items-start gap-3 border-b border-[#EFECE4] pb-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F2]">
          {icon}
        </div>
        <div>
          <h3 className="text-base font-bold text-[#10243E]">{title}</h3>
          <p className="text-xs text-[#3E526A]">{subtitle}</p>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <h4 className="text-xs font-bold tracking-wide text-[#0A524C]">
            Strengths
          </h4>
          <ul className="mt-2 space-y-2">
            {data.strengths.map((item, idx) => (
              <li
                key={`str-${idx}`}
                className="flex items-start gap-2 text-sm leading-relaxed text-[#10243E]"
              >
                <Check
                  className="mt-1 h-4 w-4 shrink-0 text-[#0B6E4F]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-[#EFECE4] pt-3.5">
          <h4 className="text-xs font-bold tracking-wide text-[#10243E]">
            Actionable Revision Suggestions
          </h4>
          <ul className="mt-2 space-y-2">
            {data.suggestions.map((item, idx) => (
              <li
                key={`sug-${idx}`}
                className="flex items-start gap-2 text-sm leading-relaxed text-[#10243E]"
              >
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-[#0D736B]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
};

export const FeedbackSection: React.FC<FeedbackSectionProps> = ({
  feedback,
  isSubmittingFeedback,
  onAskAssistant,
}) => {
  const [question, setQuestion] = useState('');
  const [assistantReply, setAssistantReply] = useState<string | null>(null);
  const [askError, setAskError] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setAskError('Please type a question before asking the assistant.');
      return;
    }
    setAskError(null);
    setIsAsking(true);
    try {
      const reply = await onAskAssistant(trimmed);
      setAssistantReply(reply);
    } catch (err) {
      setAskError(err instanceof Error ? err.message : 'Unable to reach the assistant right now.');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <section id="feedback" aria-labelledby="feedback-heading" className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="feedback-heading"
            className="font-display text-2xl font-bold text-[#10243E]"
          >
            Structured Practice Feedback
          </h2>
          <p className="mt-1 text-sm text-[#3E526A]">
            Qualitative strengths and revision guidance across four CELPIP criteria · No numerical scores
          </p>
        </div>
      </div>

      {isSubmittingFeedback && !feedback && (
        <div className="rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-8 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0D736B]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#10243E]">
            Reviewing your draft across all four criteria...
          </p>
        </div>
      )}

      {!feedback && !isSubmittingFeedback && (
        <div className="rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-6">
          <p className="text-sm leading-relaxed text-[#3E526A]">
            Write your response in the editor above and select{' '}
            <strong className="font-semibold text-[#10243E]">Get Practice Feedback</strong>{' '}
            to receive personalized strengths and revision advice across Content/Coherence, Vocabulary, Readability, and Task Fulfillment.
          </p>
        </div>
      )}

      {feedback && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#3E526A]">
              <span>Practice Review Summary</span>
              {feedback.aiEstimatedWordCountNote && (
                <span>{feedback.aiEstimatedWordCountNote}</span>
              )}
            </div>
            <p className="mt-2 text-[15px] leading-relaxed text-[#10243E]">
              {feedback.summary}
            </p>
            {feedback.scorePolicyNote && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#B2DDD8] bg-[#E6F4F2] px-3.5 py-2.5 text-sm text-[#0A524C]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback.scorePolicyNote}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {CARD_CONFIGS.map((card) => (
              <FeedbackCard
                key={card.key}
                title={card.title}
                subtitle={card.subtitle}
                icon={card.icon}
                data={feedback.categories[card.key]}
              />
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[#DCD7CA] bg-[#FFFFFF] p-5">
        <div className="flex items-start gap-3">
          <MessageSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#0D736B]" aria-hidden="true" />
          <div className="flex-1">
            <h3 className="text-sm font-bold text-[#10243E]">
              Ask a Question About Your Draft or Practice Feedback
            </h3>
            <p className="mt-0.5 text-xs text-[#3E526A]">
              Ask for clarification on a suggestion, tone, or practice policy. Official CELPIP scores are not provided.
            </p>

            <form onSubmit={handleAskSubmit} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
              <label htmlFor="assistant-question-input" className="sr-only">
                Ask the practice assistant a question
              </label>
              <input
                id="assistant-question-input"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g., How can I make my closing sentence sound more polite?"
                className="min-h-[42px] flex-1 rounded-lg border border-[#DCD7CA] bg-[#F7F5F0] px-3.5 py-2 text-sm text-[#10243E] placeholder:text-[#5D7087] focus:border-[#0D736B] focus:bg-[#FFFFFF]"
              />
              <button
                type="submit"
                disabled={isAsking}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#0D736B] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0D736B] hover:bg-[#E6F4F2] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isAsking ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Asking...</span>
                  </>
                ) : (
                  <span>Ask Assistant</span>
                )}
              </button>
            </form>

            {askError && (
              <div
                role="alert"
                className="mt-3 flex items-center gap-2 text-sm text-[#912018]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{askError}</span>
              </div>
            )}

            {assistantReply && (
              <div className="mt-3 rounded-lg border border-[#EFECE4] bg-[#FAF9F6] p-4 text-sm leading-relaxed text-[#10243E] whitespace-pre-line">
                {assistantReply}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
