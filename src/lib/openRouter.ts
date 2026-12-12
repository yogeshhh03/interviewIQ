import axios from "axios";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type AiTaskKind = "fast" | "reasoning";

export interface AskAiOptions {
  task?: AiTaskKind;
  model?: string;
  temperature?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

const DEFAULT_MODEL = "openai/gpt-4o-mini";

function resolveModel(options: AskAiOptions): string {
  if (options.model?.trim()) {
    return options.model.trim();
  }
  if (options.task === "reasoning") {
    return process.env.OPENROUTER_INTERVIEW_MODEL?.trim() || DEFAULT_MODEL;
  }
  return process.env.OPENROUTER_FAST_MODEL?.trim() || DEFAULT_MODEL;
}

async function sendChatCompletion(
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  options: { temperature: number; jsonMode: boolean; timeoutMs: number }
): Promise<string> {
  const payload: Record<string, unknown> = {
    model,
    messages,
    temperature: options.temperature,
  };
  if (options.jsonMode) {
    payload.response_format = { type: "json_object" };
  }

  const response = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    payload,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: options.timeoutMs,
    }
  );

  const content: string | undefined =
    response?.data?.choices?.[0]?.message?.content;

  if (!content || !content.trim()) {
    throw new Error("AI returned empty response.");
  }

  return content;
}

export async function askAi(
  messages: ChatMessage[],
  options: AskAiOptions = {}
): Promise<string> {
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    throw new Error("Messages array is empty.");
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const primaryModel = resolveModel(options);
  const temperature =
    typeof options.temperature === "number"
      ? options.temperature
      : options.task === "reasoning"
        ? 0.55
        : 0.25;
  const jsonMode = Boolean(options.jsonMode);
  const timeoutMs = options.timeoutMs ?? 28000;

  try {
    return await sendChatCompletion(apiKey, primaryModel, messages, {
      temperature,
      jsonMode,
      timeoutMs,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const apiMsg = (
        error.response?.data as { error?: { message?: string } } | undefined
      )?.error?.message;

      // Retry cleanly if a custom model rejects response_format or is unavailable.
      if (jsonMode && status === 400 && /response_format/i.test(apiMsg || "")) {
        return await sendChatCompletion(apiKey, primaryModel, messages, {
          temperature,
          jsonMode: false,
          timeoutMs,
        });
      }

      if (
        primaryModel !== DEFAULT_MODEL &&
        (status === 400 || status === 402 || status === 404 || status === 429)
      ) {
        console.warn(
          `OpenRouter primary model (${primaryModel}) returned ${status}; falling back to ${DEFAULT_MODEL}.`
        );
        return await sendChatCompletion(apiKey, DEFAULT_MODEL, messages, {
          temperature,
          jsonMode,
          timeoutMs,
        });
      }

      console.error("OpenRouter Error:", status ?? error.code ?? error.message);
      if (error.code === "ECONNABORTED") {
        throw new Error("AI request timed out. Please try again.");
      }
      if (apiMsg) {
        throw new Error(`AI service error (${status ?? "API"}): ${apiMsg}`);
      }
      throw new Error("OpenRouter API Error");
    }

    const msg = error instanceof Error ? error.message : "OpenRouter API Error";
    console.error("OpenRouter Error:", msg);
    throw new Error(msg);
  }
}

export function parseAiJson<T>(rawContent: string): T {
  const cleanJson = rawContent
    .replace(/```json\n?/gi, "")
    .replace(/```\n?/gi, "")
    .trim();

  try {
    return JSON.parse(cleanJson) as T;
  } catch {
    const firstBrace = cleanJson.indexOf("{");
    const lastBrace = cleanJson.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleanJson.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error("AI returned an invalid JSON format. Please try again.");
  }
}
