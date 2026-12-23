/**
 * Hợp đồng chung cho mọi nhà cung cấp mô hình chấm bài (Gemini, DeepSeek…).
 *
 * Provider chỉ làm MỘT việc: gửi system instruction + user message, yêu cầu
 * JSON, trả về chuỗi JSON thô. Mọi logic chấm (đếm từ, tính lại điểm, ép trần
 * khi gắn cờ) nằm ở `src/lib/triet-grade.ts`, nên đổi provider không phải sửa
 * logic chấm.
 */

export interface JsonCompletionRequest {
  /** System instruction (đã gồm câu chống prompt injection). */
  system: string;
  /** User message: dữ liệu đề + bài làm bọc trong `<student_answer>`. */
  user: string;
  /** Huỷ yêu cầu (timeout hoặc client ngắt). */
  signal?: AbortSignal;
}

export interface JsonCompletionResult {
  /** Văn bản mô hình trả về — kỳ vọng là một JSON object. */
  text: string;
  /** Model thực sự đã trả lời (để biết có rơi vào model dự phòng không). */
  model: string;
}

export interface GradingProvider {
  /** Tên provider, ví dụ `"gemini"`. */
  readonly name: string;
  completeJson(request: JsonCompletionRequest): Promise<JsonCompletionResult>;
}

/**
 * Phân loại lỗi để route trả thông báo phù hợp:
 *  - `overloaded`  : bị giới hạn tốc độ / quá tải (429, 503…) kể cả sau khi đã thử model dự phòng.
 *  - `config`      : thiếu API key, key sai, model không tồn tại… (lỗi của người vận hành).
 *  - `bad_response`: mô hình trả về rỗng, bị chặn, hoặc không phải JSON hợp lệ.
 *  - `network`     : timeout / lỗi mạng.
 */
export type AiProviderErrorKind = "overloaded" | "config" | "bad_response" | "network";

export class AiProviderError extends Error {
  readonly kind: AiProviderErrorKind;
  /** Mã HTTP của nhà cung cấp, nếu có. */
  readonly status?: number;

  constructor(kind: AiProviderErrorKind, message: string, options?: { status?: number; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = "AiProviderError";
    this.kind = kind;
    this.status = options?.status;
  }
}
