/**
 * Chọn provider chấm bài theo `process.env.AI_PROVIDER` (mặc định `"gemini"`).
 *
 * ── Thêm DeepSeek (hoặc provider khác) ───────────────────────────────────────
 * 1. Tạo `src/lib/ai/providers/deepseek.ts` export
 *      `createDeepSeekProviderFromEnv(): GradingProvider`
 *    DeepSeek dùng API kiểu OpenAI: POST `${DEEPSEEK_BASE_URL}/chat/completions`
 *    với `messages: [{ role: "system", content: system }, { role: "user", content: user }]`,
 *    `response_format: { type: "json_object" }`, `temperature: 0.1`; lấy
 *    `choices[0].message.content` làm `text`. Ném `AiProviderError("overloaded")`
 *    khi gặp 429/503 để route hiện thông báo "quá tải" thân thiện.
 * 2. Bỏ comment nhánh `case "deepseek"` bên dưới.
 * 3. Đặt `AI_PROVIDER=deepseek` + `DEEPSEEK_API_KEY` (+ `DEEPSEEK_MODEL`) trong `.env.local`.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { createGeminiProviderFromEnv } from "./providers/gemini";
// import { createDeepSeekProviderFromEnv } from "./providers/deepseek";
import { AiProviderError, type GradingProvider } from "./types";

export { AiProviderError, type AiProviderErrorKind, type GradingProvider } from "./types";

export type AiProviderName = "gemini" /* | "deepseek" */;

let cached: { key: string; provider: GradingProvider } | undefined;

export function getGradingProvider(): GradingProvider {
  const name = (process.env.AI_PROVIDER?.trim().toLowerCase() || "gemini") as AiProviderName;
  if (cached?.key === name) return cached.provider;

  let provider: GradingProvider;
  switch (name) {
    case "gemini":
      provider = createGeminiProviderFromEnv();
      break;
    // case "deepseek":
    //   provider = createDeepSeekProviderFromEnv();
    //   break;
    default:
      throw new AiProviderError("config", `AI_PROVIDER không hỗ trợ: "${name}"`);
  }

  cached = { key: name, provider };
  return provider;
}
