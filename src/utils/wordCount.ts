export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getWordTargetStatus(words: number): {
  status: 'empty' | 'under' | 'target' | 'over';
  label: string;
} {
  if (words === 0) {
    return { status: 'empty', label: 'Target: 150–200 words' };
  }
  if (words < 150) {
    return { status: 'under', label: `Under target (${150 - words} more to reach 150)` };
  }
  if (words <= 200) {
    return { status: 'target', label: 'Within target range (150–200 words)' };
  }
  return { status: 'over', label: `Above 200-word guide (+${words - 200} words)` };
}
