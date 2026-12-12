import axios from "axios";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function askAi(messages: ChatMessage[]): Promise<string> {
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    throw new Error("Messages array is empty.");
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  try {
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "openai/gpt-4o-mini",
        messages,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        timeout: 25000,
      }
    );

    const content: string | undefined =
      response?.data?.choices?.[0]?.message?.content;

    if (!content || !content.trim()) {
      throw new Error("AI returned empty response.");
    }

    return content;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(
        "OpenRouter Error:",
        error.response?.status ?? error.code ?? error.message
      );
      if (error.code === "ECONNABORTED") {
        throw new Error("AI request timed out. Please try again.");
      }
      const apiMsg = (
        error.response?.data as { error?: { message?: string } } | undefined
      )?.error?.message;
      if (apiMsg) {
        throw new Error(
          `AI service error (${error.response?.status ?? "API"}): ${apiMsg}`
        );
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
