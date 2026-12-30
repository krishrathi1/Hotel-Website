import Groq from "groq-sdk";
import { env } from "../config/env.js";

export type ChatMessageParam =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: any[] }
  | { role: "tool"; tool_call_id: string; content: string };

export interface GroqCompletionResult {
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
}

export interface GroqProvider {
  isConfigured(): boolean;
  complete(
    messages: ChatMessageParam[],
    tools: any[]
  ): Promise<GroqCompletionResult>;
}

class OfficialGroqProvider implements GroqProvider {
  private client: Groq | null = null;

  private getClient(): Groq {
    if (!this.client) {
      this.client = new Groq({
        apiKey: env.GROQ_API_KEY,
        timeout: 9000,
      });
    }
    return this.client;
  }

  isConfigured(): boolean {
    return Boolean(env.GROQ_API_KEY && env.GROQ_API_KEY.trim().length > 10);
  }

  async complete(
    messages: ChatMessageParam[],
    tools: any[]
  ): Promise<GroqCompletionResult> {
    if (!this.isConfigured()) {
      throw new Error("GROQ_API_KEY_NOT_CONFIGURED");
    }

    const candidateModels = Array.from(
      new Set([env.GROQ_MODEL, "openai/gpt-oss-20b", "qwen/qwen3.8-27b"])
    );
    let lastError: any;

    for (const model of candidateModels) {
      try {
        const res = await this.getClient().chat.completions.create({
          model,
          messages: messages as any,
          tools: tools as any,
          tool_choice: "auto",
          temperature: 0.2,
          max_tokens: 1024,
        });

        const msg = res.choices[0]?.message;
        return {
          content: msg?.content ?? null,
          tool_calls: msg?.tool_calls as any,
        };
      } catch (err: any) {
        lastError = err;
        const status = err?.status ?? err?.statusCode;
        const canFallbackModel = status === 429 || status === 404;
        if (!canFallbackModel) break;
      }
    }

    throw lastError;
  }
}

export let groqProvider: GroqProvider = new OfficialGroqProvider();

export function setGroqProviderForTesting(provider: GroqProvider) {
  groqProvider = provider;
}

export function resetGroqProvider() {
  groqProvider = new OfficialGroqProvider();
}
