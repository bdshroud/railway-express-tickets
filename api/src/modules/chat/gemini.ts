import { GoogleGenAI } from "@google/genai";

import { getGeminiKey } from "../../config/env.ts";

let cachedClient: { apiKey: string; model: string; ai: GoogleGenAI } | null =
  null;

export function getGeminiClient(): { ai: GoogleGenAI; model: string } {
  const { gemini_api_key: apiKey, gemini_model: model } = getGeminiKey();

  if (!apiKey || !model) {
    throw new Error("GEMINI_API_KEY and GEMINI_AI_MODEL must be set.");
  }

  if (
    !cachedClient ||
    cachedClient.apiKey !== apiKey ||
    cachedClient.model !== model
  ) {
    cachedClient = {
      apiKey,
      model,
      ai: new GoogleGenAI({ apiKey }),
    };
  }

  return { ai: cachedClient.ai, model: cachedClient.model };
}
