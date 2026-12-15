/**
 * Provider Gemini, gọi thẳng REST API `generateContent` bằng `fetch` (không cần
 * thêm thư viện `@google/genai`).
 *
 * Biến môi trường:
 *  - `GEMINI_API_KEY`        (bắt buộc)
 *  - `GEMINI_MODEL`          (mặc định `gemini-flash-latest`)
 *  - `GEMINI_FALLBACK_MODEL` (mặc định `gemini-flash-lite-latest`) — tự chuyển
 *    sang khi model chính quá tải: trả 429/500/503/504 hoặc treo quá 25 giây
 *    (model chính lúc cao điểm có thể "im lặng" cả phút thay vì trả 503).
 */
import { AiProviderError, type GradingProvider, type JsonCompletionRequest } from "../types";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-flash-latest";
const DEFAULT_FALLBACK_MODEL = "gemini-flash-lite-latest";
/**
 * Thời gian chờ mỗi model. Tổng 25 + 45 = 70 giây, vừa trong `maxDuration = 75`
 * của route; một bài dài trên model lite mất ~30 giây.
 */
const PRIMARY_TIMEOUT_MS = 25_000;
const FALLBACK_TIMEOUT_MS = 45_000;
/** Mã giả cho "hết thời gian chờ" — xử lý như quá tải. */
const TIMEOUT_STATUS = 408;
/** Lỗi tạm thời → thử model dự phòng. 429 = hết hạn mức RPM/RPD, 503 = model quá tải. */
const OVERLOAD_STATUSES = new Set([TIMEOUT_STATUS, 429, 500, 503, 504]);

interface GeminiConfig {
  apiKey: string;
  model: string;
  fallbackModel: string;
  fetchImpl?: typeof fetch;
  timeoutsMs?: { primary: number; fallback: number };
}

interface GeminiResponse {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; message?: string; status?: string };
}

/** Lỗi HTTP của một model, giữ lại status để quyết định có fallback không. */
class GeminiHttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function stripModelPrefix(model: string): string {
  return model.trim().replace(/^models\//, "");
}

export function createGeminiProvider(config: GeminiConfig): GradingProvider {
  const fetchImpl = config.fetchImpl ?? fetch;
  const primary = stripModelPrefix(config.model);
  const fallback = stripModelPrefix(config.fallbackModel);
  const timeouts = config.timeoutsMs ?? { primary: PRIMARY_TIMEOUT_MS, fallback: FALLBACK_TIMEOUT_MS };

  async function callModel(model: string, request: JsonCompletionRequest, timeoutMs: number): Promise<string> {
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = request.signal ? AbortSignal.any([request.signal, timeout]) : timeout;

    let res: Response;
    let body: GeminiResponse;
    try {
      res = await fetchImpl(`${API_BASE}/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": config.apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.system }] },
          contents: [{ role: "user", parts: [{ text: request.user }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
        }),
        signal,
      });
      body = (await res.json().catch((e: unknown) => {
        if (signal.aborted) throw e;
        return {};
      })) as GeminiResponse;
    } catch (cause) {
      if (timeout.aborted && !request.signal?.aborted) {
        throw new GeminiHttpError(TIMEOUT_STATUS, `quá ${timeoutMs / 1000} giây không phản hồi`);
      }
      throw new AiProviderError("network", `Không gọi được Gemini (${model})`, { cause });
    }

    if (!res.ok) {
      throw new GeminiHttpError(res.status, body.error?.message ?? `HTTP ${res.status}`);
    }

    if (body.promptFeedback?.blockReason) {
      throw new AiProviderError("bad_response", `Gemini chặn yêu cầu: ${body.promptFeedback.blockReason}`);
    }
    const candidate = body.candidates?.[0];
    const text = (candidate?.content?.parts ?? [])
      .filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text)
      .join("")
      .trim();
    if (!text) {
      throw new AiProviderError(
        "bad_response",
        `Gemini (${model}) không trả nội dung (finishReason: ${candidate?.finishReason ?? "?"})`,
      );
    }
    return text;
  }

  function toProviderError(error: GeminiHttpError, model: string): AiProviderError {
    const kind = OVERLOAD_STATUSES.has(error.status) ? "overloaded" : "config";
    return new AiProviderError(kind, `Gemini (${model}) lỗi ${error.status}: ${error.message}`, {
      status: error.status,
      cause: error,
    });
  }

  return {
    name: "gemini",
    async completeJson(request) {
      try {
        return { text: await callModel(primary, request, timeouts.primary), model: primary };
      } catch (error) {
        const canFallback =
          error instanceof GeminiHttpError && OVERLOAD_STATUSES.has(error.status) && fallback && fallback !== primary;
        if (!canFallback) throw error instanceof GeminiHttpError ? toProviderError(error, primary) : error;
        console.warn(`[ai/gemini] ${primary} lỗi ${error.status} (${error.message}) → chuyển sang ${fallback}`);
      }

      try {
        return { text: await callModel(fallback, request, timeouts.fallback), model: fallback };
      } catch (error) {
        throw error instanceof GeminiHttpError ? toProviderError(error, fallback) : error;
      }
    },
  };
}

/** Provider Gemini đọc cấu hình từ biến môi trường. */
export function createGeminiProviderFromEnv(): GradingProvider {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new AiProviderError("config", "Thiếu biến môi trường GEMINI_API_KEY");
  return createGeminiProvider({
    apiKey,
    model: process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL,
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_MODEL,
  });
}
