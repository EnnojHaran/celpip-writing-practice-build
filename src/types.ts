export type TaskType = 'task1' | 'task2';

export interface PracticePrompt {
  id: string;
  taskType: TaskType;
  title: string;
  source: 'built-in' | 'generated';
  topic?: string;
  formatNote?: string;
  recipient?: string;
  scenario: string;
  items: string[];
  instruction: string;
}

export interface FeedbackCategory {
  strengths: string[];
  suggestions: string[];
}

export interface FeedbackResult {
  summary: string;
  scorePolicyNote?: string;
  aiEstimatedWordCountNote?: string;
  categories: {
    contentCoherence: FeedbackCategory;
    vocabulary: FeedbackCategory;
    readability: FeedbackCategory;
    taskFulfillment: FeedbackCategory;
  };
}

export interface ModelAnswerResult {
  modelAnswer: string;
  keyHighlights: string[];
  estimatedWordCountLabel: string;
}

export interface DraftRevision {
  id: string;
  text: string;
  wordCount: number;
  savedAt: string;
  promptId: string;
  promptTitle: string;
}
