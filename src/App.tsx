import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { PromptControls } from './components/PromptControls';
import { QuestionPanel } from './components/QuestionPanel';
import { WritingEditor } from './components/WritingEditor';
import { FeedbackSection } from './components/FeedbackSection';
import { RevisionComparison } from './components/RevisionComparison';
import { ModelAnswerSection } from './components/ModelAnswerSection';
import { BUILT_IN_INTERCOM_PROMPT } from './data/builtInPrompt';
import { countWords } from './utils/wordCount';
import { postApiJson } from './utils/api';
import type {
  DraftRevision,
  FeedbackResult,
  ModelAnswerResult,
  PracticePrompt,
  TaskType,
} from './types';

const TASK_DURATION_SECONDS: Record<TaskType, number> = {
  task1: 27 * 60,
  task2: 26 * 60,
};

export default function App() {
  const [selectedTask, setSelectedTask] = useState<TaskType>('task1');
  const [topic, setTopic] = useState<string>('');
  const [activePrompt, setActivePrompt] = useState<PracticePrompt>(BUILT_IN_INTERCOM_PROMPT);
  const [lastTask2Prompt, setLastTask2Prompt] = useState<PracticePrompt | null>(null);

  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);

  const [draft, setDraft] = useState<string>('');
  const [revisions, setRevisions] = useState<DraftRevision[]>([]);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);

  const [secondsLeft, setSecondsLeft] = useState<number>(TASK_DURATION_SECONDS.task1);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);

  const [modelAnswer, setModelAnswer] = useState<ModelAnswerResult | null>(null);
  const [isModelAnswerOpen, setIsModelAnswerOpen] = useState<boolean>(false);
  const [isLoadingModelAnswer, setIsLoadingModelAnswer] = useState<boolean>(false);
  const [modelAnswerError, setModelAnswerError] = useState<string | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const applyNewPrompt = useCallback((nextPrompt: PracticePrompt) => {
    setActivePrompt(nextPrompt);
    if (nextPrompt.taskType === 'task2') {
      setLastTask2Prompt(nextPrompt);
    }
    setFeedback(null);
    setModelAnswer(null);
    setIsModelAnswerOpen(false);
    setModelAnswerError(null);
    setSubmitError(null);
    setValidationError(null);
  }, []);

  const fetchGeneratedPrompt = useCallback(
    async (taskType: TaskType, topicText: string) => {
      setIsGeneratingPrompt(true);
      setPromptError(null);
      try {
        const data = await postApiJson<PracticePrompt>('/api/prompt', {
          taskType,
          topic: topicText,
        });
        applyNewPrompt(data);
      } catch (err) {
        setPromptError(
          err instanceof Error ? err.message : 'Unable to generate a practice question right now.'
        );
      } finally {
        setIsGeneratingPrompt(false);
      }
    },
    [applyNewPrompt]
  );

  const handleSelectTask = (task: TaskType) => {
    setSelectedTask(task);
    setTimerRunning(false);
    setSecondsLeft(TASK_DURATION_SECONDS[task]);
    setPromptError(null);

    if (task === 'task1') {
      if (activePrompt.taskType !== 'task1') {
        applyNewPrompt(BUILT_IN_INTERCOM_PROMPT);
      }
    } else if (activePrompt.taskType !== 'task2') {
      if (lastTask2Prompt) {
        applyNewPrompt(lastTask2Prompt);
      } else {
        void fetchGeneratedPrompt('task2', topic);
      }
    }
  };

  const handleGeneratePrompt = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchGeneratedPrompt(selectedTask, topic);
  };

  const handleLoadBuiltIn = () => {
    setSelectedTask('task1');
    setTimerRunning(false);
    setSecondsLeft(TASK_DURATION_SECONDS.task1);
    setPromptError(null);
    applyNewPrompt(BUILT_IN_INTERCOM_PROMPT);
  };

  const saveDraftRevision = useCallback(
    (textToSave: string, showNotice = false) => {
      const trimmed = textToSave.trim();
      if (!trimmed) {
        if (showNotice) {
          setValidationError('Write some text before saving a snapshot for comparison.');
        }
        return;
      }

      setRevisions((prev) => {
        if (prev.length > 0 && prev[0].text.trim() === trimmed) {
          return prev;
        }
        const timestamp = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        const entry: DraftRevision = {
          id: `rev-${Date.now()}`,
          text: textToSave,
          wordCount: countWords(textToSave),
          savedAt: timestamp,
          promptId: activePrompt.id,
          promptTitle: activePrompt.title,
        };
        return [entry, ...prev];
      });

      if (showNotice) {
        setSnapshotNotice('Draft snapshot saved to this session for comparison.');
        window.setTimeout(() => setSnapshotNotice(null), 3500);
      }
    },
    [activePrompt.id, activePrompt.title]
  );

  const handleDraftChange = (text: string) => {
    setDraft(text);
    if (validationError && text.trim().length > 0) {
      setValidationError(null);
    }
  };

  const handleSubmitFeedback = async () => {
    if (draft.trim().length === 0) {
      setValidationError('Please write a draft response before requesting feedback.');
      return;
    }

    setValidationError(null);
    setSubmitError(null);
    setIsSubmittingFeedback(true);

    try {
      const data = await postApiJson<FeedbackResult>('/api/feedback', {
        taskType: activePrompt.taskType,
        prompt: activePrompt,
        draft,
      });

      saveDraftRevision(draft, false);
      setFeedback(data);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Feedback request failed due to a connection issue.'
      );
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleAskAssistant = async (question: string): Promise<string> => {
    const data = await postApiJson<{ reply?: string }>('/api/ask', {
      question,
      prompt: activePrompt,
      draft,
    });
    return data.reply || '';
  };

  const handleRequestModelAnswer = async () => {
    setIsLoadingModelAnswer(true);
    setModelAnswerError(null);
    try {
      const data = await postApiJson<ModelAnswerResult>('/api/model-answer', {
        taskType: activePrompt.taskType,
        prompt: activePrompt,
      });
      setModelAnswer(data);
      setIsModelAnswerOpen(true);
    } catch (err) {
      setModelAnswerError(
        err instanceof Error ? err.message : 'Unable to generate a sample model answer.'
      );
    } finally {
      setIsLoadingModelAnswer(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#10243E]">
      <TopBar onLoadBuiltIn={handleLoadBuiltIn} />

      <main className="mx-auto max-w-[1280px] space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#10243E] sm:text-3xl [text-wrap:balance]">
              Focused CELPIP-General Writing Practice
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#3E526A]">
              Draft Task 1 emails and Task 2 survey responses alongside your prompt, track your 150–200 word target, and receive qualitative revision feedback.
            </p>
          </div>
          <p className="text-xs font-medium text-[#3E526A] whitespace-nowrap">
            Practice feedback only · No login or saved user data
          </p>
        </div>

        <div id="workspace" className="space-y-6">
          <PromptControls
            selectedTask={selectedTask}
            topic={topic}
            isGeneratingPrompt={isGeneratingPrompt}
            promptError={promptError}
            onSelectTask={handleSelectTask}
            onTopicChange={setTopic}
            onGeneratePrompt={handleGeneratePrompt}
            onLoadBuiltIn={handleLoadBuiltIn}
          />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <QuestionPanel prompt={activePrompt} />
            </div>

            <div className="lg:col-span-7">
              <WritingEditor
                taskType={activePrompt.taskType}
                draft={draft}
                secondsLeft={secondsLeft}
                timerRunning={timerRunning}
                isSubmittingFeedback={isSubmittingFeedback}
                validationError={validationError}
                submitError={submitError}
                snapshotNotice={snapshotNotice}
                onDraftChange={handleDraftChange}
                onStartTimer={() => setTimerRunning(true)}
                onPauseTimer={() => setTimerRunning(false)}
                onResetTimer={() => {
                  setTimerRunning(false);
                  setSecondsLeft(TASK_DURATION_SECONDS[selectedTask]);
                }}
                onSubmitFeedback={() => void handleSubmitFeedback()}
                onSaveSnapshot={() => saveDraftRevision(draft, true)}
                onClearDraft={() => {
                  setDraft('');
                  setValidationError(null);
                  setSubmitError(null);
                }}
              />
            </div>
          </div>
        </div>

        <FeedbackSection
          feedback={feedback}
          isSubmittingFeedback={isSubmittingFeedback}
          onAskAssistant={handleAskAssistant}
        />

        <RevisionComparison
          currentDraft={draft}
          revisions={revisions}
          onRestoreDraft={(text) => {
            setDraft(text);
            setValidationError(null);
          }}
        />

        <ModelAnswerSection
          modelAnswer={modelAnswer}
          isOpen={isModelAnswerOpen}
          isLoading={isLoadingModelAnswer}
          error={modelAnswerError}
          onRequestModelAnswer={() => void handleRequestModelAnswer()}
          onHideModelAnswer={() => setIsModelAnswerOpen(false)}
        />
      </main>

      <footer className="mt-10 border-t border-[#DCD7CA] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 py-6 text-xs leading-relaxed text-[#3E526A] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D736B]" aria-hidden="true" />
            <p>
              <strong className="font-semibold text-[#10243E]">Practice-Only Notice:</strong>{' '}
              This assistant is an independent practice tool and does not assign official CELPIP scores. No account login is required, and no drafts are stored outside your current browser session.
            </p>
          </div>
          <span className="whitespace-nowrap font-medium text-[#3E526A]">
            CELPIP Writing Practice Assistant
          </span>
        </div>
      </footer>
    </div>
  );
}
