export async function postApiJson<T>(endpoint: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      'Unable to reach the practice server. Check your network connection and try again.'
    );
  }

  const rawText = await response.text();
  const contentType = response.headers.get('content-type') || '';

  let parsed: (T & { error?: string }) | null = null;
  if (rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (!parsed) {
    const looksLikeHtml =
      contentType.includes('text/html') || rawText.trimStart().startsWith('<');
    if (looksLikeHtml) {
      throw new Error(
        `The practice API (${endpoint}) returned an HTML page instead of JSON (HTTP ${response.status}). Please retry in a few moments.`
      );
    }
    throw new Error(
      `Received an unreadable server response (HTTP ${response.status}). Please try again.`
    );
  }

  if (!response.ok) {
    throw new Error(
      parsed.error || `The practice request failed (HTTP ${response.status}). Please try again.`
    );
  }

  return parsed;
}
