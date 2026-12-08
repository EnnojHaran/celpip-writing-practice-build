export interface DiffSegment {
  type: 'equal' | 'added' | 'removed';
  text: string;
}

function tokenizeWords(input: string): string[] {
  return input.trim() === '' ? [] : input.trim().split(/\s+/);
}

export function computeWordDiff(previousText: string, currentText: string): DiffSegment[] {
  const prevWords = tokenizeWords(previousText);
  const currWords = tokenizeWords(currentText);

  const n = prevWords.length;
  const m = currWords.length;

  // Guard against extreme lengths while remaining fast for typical 150-300 word essays
  if (n * m > 250000) {
    return [
      { type: 'removed', text: previousText },
      { type: 'added', text: currentText },
    ];
  }

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (prevWords[i] === currWords[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const segments: DiffSegment[] = [];
  let i = 0;
  let j = 0;

  const pushSegment = (type: DiffSegment['type'], word: string) => {
    const last = segments[segments.length - 1];
    if (last && last.type === type) {
      last.text += ` ${word}`;
    } else {
      segments.push({ type, text: word });
    }
  };

  while (i < n && j < m) {
    if (prevWords[i] === currWords[j]) {
      pushSegment('equal', prevWords[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      pushSegment('removed', prevWords[i]);
      i++;
    } else {
      pushSegment('added', currWords[j]);
      j++;
    }
  }

  while (i < n) {
    pushSegment('removed', prevWords[i]);
    i++;
  }

  while (j < m) {
    pushSegment('added', currWords[j]);
    j++;
  }

  return segments;
}
