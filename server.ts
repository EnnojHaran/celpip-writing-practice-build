import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION =
  "You are a CELPIP-General Writing practice assistant. Ask the learner to choose Task 1 (email) or Task 2 (survey). For Task 1, generate an original email scenario with a recipient and three things to address. For Task 2, generate an original survey question with two options and ask the learner to explain their choice. Wait for the learner to answer before giving personalized feedback. Review the answer using Content/Coherence, Vocabulary, Readability, and Task Fulfillment. Give specific strengths and revision suggestions. If asked for an official CELPIP score, explain that you provide practice feedback only.Label any AI-generated word count as an estimate.If someone requests an official score without submitting writing, explain that you provide practice feedback only and ask for their draft. Refer to a practice question only if one appears in the current chat.If the learner selects Task 2 but asks for an email format, briefly explain that Task 2 uses a direct survey response. Continue with a survey question that gives exactly two options and asks the learner to choose one and explain why.";

const MODEL_NAME = "gemini-4-hydrogen";

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("500") ||
    msg.includes("INTERNAL") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ETIMEDOUT")
  );
}

async function generateWithRetry<T>(operation: () => Promise<T>, maxAttempts = 4): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts && isTransientError(error)) {
        const delayMs = 600 * attempt + Math.floor(Math.random() * 250);
        await sleep(delayMs);
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

function extractNestedErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: { message?: string; status?: string; code?: number };
        message?: string;
      };
      if (parsed.error?.message) {
        return parsed.error.message;
      }
      if (parsed.message) {
        return parsed.message;
      }
    } catch {
      // Keep original text if not JSON
    }
  }
  return trimmed;
}

// Note: Preview nginx intercepts 403 and 502/503/504 with HTML pages (forbidden.html / warmup.html),
// so API error responses use non-intercepted statuses (400, 401, 429, 500) to preserve JSON payloads.
function getErrorPayload(error: unknown): { status: number; message: string } {
  const rawMessage =
    error instanceof Error ? error.message : "An unexpected error occurred while contacting Gemini.";
  const readableDetail = extractNestedErrorMessage(rawMessage);

  if (rawMessage.includes("GEMINI_API_KEY is not configured")) {
    return {
      status: 500,
      message:
        "Server Gemini API key is not configured. Please verify GEMINI_API_KEY in Settings > Secrets and restart the app.",
    };
  }
  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("403") ||
    rawMessage.includes("401")
  ) {
    return {
      status: 401,
      message:
        "Server Gemini authentication failed. Please check the API key configured in AI Studio Settings > Secrets.",
    };
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("429")) {
    return {
      status: 429,
      message:
        "The AI service rate limit was reached. Please wait a few seconds and try again.",
    };
  }
  if (
    rawMessage.includes("503") ||
    rawMessage.includes("UNAVAILABLE") ||
    rawMessage.toLowerCase().includes("high demand")
  ) {
    return {
      status: 500,
      message:
        "The Gemini model is temporarily busy due to high demand. Please wait a few seconds and click Retry.",
    };
  }
  if (error instanceof SyntaxError) {
    return {
      status: 500,
      message:
        "The AI response format could not be read cleanly. Please try submitting again.",
    };
  }
  return {
    status: 500,
    message: readableDetail || "The AI service returned an unexpected error. Please try again.",
  };
}

function formatPromptContext(prompt: {
  taskType?: string;
  title?: string;
  recipient?: string;
  scenario?: string;
  items?: string[];
  instruction?: string;
}): string {
  const taskLabel = prompt.taskType === "task2" ? "Task 2 (Survey Response)" : "Task 1 (Email)";
  const lines = [
    `Task Type: ${taskLabel}`,
    `Title: ${prompt.title ?? "Practice Prompt"}`,
  ];
  if (prompt.recipient) {
    lines.push(`Recipient: ${prompt.recipient}`);
  }
  if (prompt.scenario) {
    lines.push(`Scenario: ${prompt.scenario}`);
  }
  if (Array.isArray(prompt.items) && prompt.items.length > 0) {
    const label = prompt.taskType === "task2" ? "Survey Options" : "Requirements";
    lines.push(`${label}:`);
    prompt.items.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item}`);
    });
  }
  if (prompt.instruction) {
    lines.push(`Instruction: ${prompt.instruction}`);
  }
  return lines.join("\n");
}

function createApiRouter() {
  const apiRouter = express.Router();
  apiRouter.use(express.json({ limit: "1mb" }));

  apiRouter.get("/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  apiRouter.post("/prompt", async (req: Request, res: Response) => {
    try {
      const { taskType, topic } = req.body as { taskType?: string; topic?: string };
      if (taskType !== "task1" && taskType !== "task2") {
        res.status(400).json({ error: "Please choose either Task 1 (email) or Task 2 (survey)." });
        return;
      }

      const cleanTopic = typeof topic === "string" ? topic.trim().slice(0, 160) : "";
      const ai = createAiClient();

      const userPrompt =
        taskType === "task1"
          ? [
              "Generate an original CELPIP-General Writing Task 1 (Email) practice question.",
              cleanTopic
                ? `Learner topic preference: "${cleanTopic}".`
                : "Choose a realistic everyday or workplace adult scenario.",
              "Provide: a short title, a specific recipient role, a clear 2-3 sentence scenario, exactly 3 distinct things to address in the 'items' array, and a concise instruction recommending 150-200 words. Leave 'formatNote' empty.",
            ].join("\n")
          : [
              "Generate an original CELPIP-General Writing Task 2 (Survey) practice question.",
              cleanTopic
                ? `Learner topic preference or request: "${cleanTopic}".`
                : "Choose a realistic community, workplace, or city decision topic.",
              "If the learner's topic asks for an email format, put a brief explanation in 'formatNote' noting that Task 2 uses a direct survey response (otherwise leave 'formatNote' empty). Always continue with a survey question: leave 'recipient' empty, write the survey scenario and question in 'scenario', provide exactly 2 distinct options (Option A and Option B) in 'items', and set 'instruction' asking the learner to choose one option and explain why in about 150-200 words.",
            ].join("\n");

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: userPrompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "Short clear title for the writing prompt." },
                formatNote: {
                  type: Type.STRING,
                  description:
                    "Brief note if learner selected Task 2 but asked for an email format; otherwise empty string.",
                },
                recipient: {
                  type: Type.STRING,
                  description: "Email recipient for Task 1; empty string for Task 2.",
                },
                scenario: {
                  type: Type.STRING,
                  description: "Original scenario or survey context and question.",
                },
                items: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Exactly 3 requirements for Task 1, or exactly 2 options for Task 2.",
                },
                instruction: {
                  type: Type.STRING,
                  description: "Task instruction asking the learner to write 150-200 words.",
                },
              },
              required: ["title", "formatNote", "recipient", "scenario", "items", "instruction"],
            },
          },
        })
      );

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText) as {
        title?: string;
        formatNote?: string;
        recipient?: string;
        scenario?: string;
        items?: string[];
        instruction?: string;
      };

      res.json({
        id: `gen-${Date.now()}`,
        taskType,
        source: "generated",
        topic: cleanTopic || undefined,
        title: parsed.title || (taskType === "task1" ? "Email Practice Task" : "Survey Practice Task"),
        formatNote: parsed.formatNote?.trim() || undefined,
        recipient: taskType === "task1" ? parsed.recipient || "Recipient" : undefined,
        scenario: parsed.scenario || "",
        items: Array.isArray(parsed.items) ? parsed.items : [],
        instruction:
          parsed.instruction ||
          (taskType === "task1"
            ? "Write an email in about 150–200 words addressing all three points."
            : "Choose one option and explain your choice in about 150–200 words."),
      });
    } catch (error) {
      const { status, message } = getErrorPayload(error);
      res.status(status).json({ error: message });
    }
  });

  apiRouter.post("/feedback", async (req: Request, res: Response) => {
    try {
      const { prompt, draft, learnerQuestion } = req.body as {
        prompt?: {
          taskType?: string;
          title?: string;
          recipient?: string;
          scenario?: string;
          items?: string[];
          instruction?: string;
        };
        draft?: string;
        learnerQuestion?: string;
      };

      if (typeof draft !== "string" || draft.trim().length === 0) {
        res.status(400).json({ error: "Please write a draft response before requesting feedback." });
        return;
      }

      if (!prompt || typeof prompt.scenario !== "string") {
        res
          .status(400)
          .json({ error: "A valid practice question is required before submitting feedback." });
        return;
      }

      const ai = createAiClient();
      const cleanQuestion =
        typeof learnerQuestion === "string" ? learnerQuestion.trim().slice(0, 400) : "";

      const userMessage = [
        "Here is the practice question in the current session:",
        formatPromptContext(prompt),
        "",
        "Here is the learner's written draft:",
        `"""\n${draft.trim()}\n"""`,
        cleanQuestion ? `\nAdditional question from the learner: "${cleanQuestion}"` : "",
        "",
        "Evaluate the draft strictly across four categories: Content/Coherence, Vocabulary, Readability, and Task Fulfillment.",
        "Rules:",
        "- Provide 2 to 3 specific strengths and 2 to 3 actionable revision suggestions per category, citing concrete examples or phrasing from the draft.",
        "- Do NOT give any numerical score, percentage, band, or CLB level.",
        "- If the learner asked for an official score, explain in 'scorePolicyNote' that you provide practice feedback only (otherwise leave 'scorePolicyNote' empty).",
        "- If you mention word count, explicitly label it as an AI estimate in 'aiEstimatedWordCountNote' (e.g., 'AI-estimated word count: ~165 words').",
      ]
        .filter(Boolean)
        .join("\n");

      const categorySchema = {
        type: Type.OBJECT,
        properties: {
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "2-3 specific strengths found in the learner draft.",
          },
          suggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "2-3 concrete, actionable revision suggestions.",
          },
        },
        required: ["strengths", "suggestions"],
      };

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: userMessage,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: {
                  type: Type.STRING,
                  description: "2-3 sentence constructive overall summary with zero numerical scores.",
                },
                scorePolicyNote: {
                  type: Type.STRING,
                  description:
                    "Explanation that only practice feedback is provided if asked for a score; empty string otherwise.",
                },
                aiEstimatedWordCountNote: {
                  type: Type.STRING,
                  description: "Optional AI word count note explicitly labeled as an estimate.",
                },
                categories: {
                  type: Type.OBJECT,
                  properties: {
                    contentCoherence: categorySchema,
                    vocabulary: categorySchema,
                    readability: categorySchema,
                    taskFulfillment: categorySchema,
                  },
                  required: [
                    "contentCoherence",
                    "vocabulary",
                    "readability",
                    "taskFulfillment",
                  ],
                },
              },
              required: [
                "summary",
                "scorePolicyNote",
                "aiEstimatedWordCountNote",
                "categories",
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const { status, message } = getErrorPayload(error);
      res.status(status).json({ error: message });
    }
  });

  apiRouter.post("/model-answer", async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body as {
        prompt?: {
          taskType?: string;
          title?: string;
          recipient?: string;
          scenario?: string;
          items?: string[];
          instruction?: string;
        };
      };

      if (!prompt || typeof prompt.scenario !== "string") {
        res
          .status(400)
          .json({ error: "A valid practice question is required to generate a model answer." });
        return;
      }

      const ai = createAiClient();
      const userMessage = [
        "Generate an original high-clarity sample CELPIP practice response (approximately 165–185 words) for this exact prompt in the current session:",
        formatPromptContext(prompt),
        "",
        "For Task 1, format as a natural, polite email with greeting, well-organized body paragraphs covering all three points, and sign-off.",
        "For Task 2, write a direct survey response clearly choosing one option and developing supporting reasons with examples (no email greeting or sign-off).",
        "Include 3 concise highlights explaining why this sample response works well, and label the AI-generated word count explicitly as an estimate.",
      ].join("\n");

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: userMessage,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                modelAnswer: {
                  type: Type.STRING,
                  description: "Original model practice response of roughly 165-185 words.",
                },
                keyHighlights: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "3 brief notes on why this response addresses the rubric well.",
                },
                estimatedWordCountLabel: {
                  type: Type.STRING,
                  description:
                    "AI-generated word count explicitly labeled as an estimate, e.g. 'AI estimate: ~175 words'.",
                },
              },
              required: ["modelAnswer", "keyHighlights", "estimatedWordCountLabel"],
            },
          },
        })
      );

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const { status, message } = getErrorPayload(error);
      res.status(status).json({ error: message });
    }
  });

  apiRouter.post("/ask", async (req: Request, res: Response) => {
    try {
      const { question, prompt, draft } = req.body as {
        question?: string;
        prompt?: {
          taskType?: string;
          title?: string;
          recipient?: string;
          scenario?: string;
          items?: string[];
          instruction?: string;
        } | null;
        draft?: string;
      };

      if (typeof question !== "string" || question.trim().length === 0) {
        res.status(400).json({ error: "Please enter a question for the practice assistant." });
        return;
      }

      const ai = createAiClient();
      const hasDraft = typeof draft === "string" && draft.trim().length > 0;
      const contextParts: string[] = [];

      if (prompt && typeof prompt.scenario === "string" && prompt.scenario.trim().length > 0) {
        contextParts.push(
          "Current practice question in this session:\n" + formatPromptContext(prompt)
        );
      } else {
        contextParts.push("No practice question is currently active in this session.");
      }

      if (hasDraft) {
        contextParts.push(`Learner's current draft:\n"""\n${draft.trim()}\n"""`);
      } else {
        contextParts.push("The learner has NOT submitted any written draft yet.");
      }

      contextParts.push(`Learner's message: "${question.trim().slice(0, 600)}"`);

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: contextParts.join("\n\n"),
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        })
      );

      res.json({
        reply: (response.text ?? "").trim(),
      });
    } catch (error) {
      const { status, message } = getErrorPayload(error);
      res.status(status).json({ error: message });
    }
  });

  // Ensure unmatched /api/* routes always return JSON instead of falling through to SPA HTML
  apiRouter.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  // Ensure body-parser / middleware errors under /api always return JSON
  apiRouter.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message =
      err instanceof Error ? err.message : "Invalid JSON request payload.";
    res.status(400).json({ error: message });
  });

  return apiRouter;
}

async function startServer() {
  const app = express();
  const apiRouter = createApiRouter();

  app.use("/api", apiRouter);

  const distDir = path.resolve(__dirname, "dist");
  const distIndex = path.join(distDir, "index.html");
  const useStaticDist =
    process.env.NODE_ENV === "production" ||
    (process.env.npm_lifecycle_event === "start" && fs.existsSync(distIndex));

  if (!useStaticDist) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get("*", (req: Request, res: Response) => {
      if (req.path === "/api" || req.path.startsWith("/api/")) {
        res.status(404).json({ error: "API endpoint not found." });
        return;
      }
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.status(404).send("Build artifacts not found. Run npm run build first.");
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
