import "server-only";

import {
  classifyFailure,
  parseModelChain,
  shouldMarkRateLimited,
  type GeminiFailure,
} from "@/lib/gemini-models";

const GEMINI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";
const MAX_WORD_LENGTH = 100;
const TOTAL_BUDGET_MS = 25_000;
const PER_MODEL_TIMEOUT_MS = 7_000;

const SYSTEM_INSTRUCTION = `Bạn là giáo viên tiếng Nhật dạy cho người Việt. Người dùng đưa một từ hoặc cụm từ tiếng Nhật thuộc BẤT KỲ chủ đề nào (đời sống hằng ngày, công việc, học thuật, kính ngữ...). Trả về DUY NHẤT một JSON { "reading": "...", "meaningVi": "...", "example": "...", "exampleVi": "..." }. reading là cách đọc của toàn bộ từ bằng hiragana khi từ có chứa chữ Hán; nếu từ chỉ gồm hiragana hoặc katakana (không có chữ Hán) thì reading PHẢI là chuỗi rỗng ""; meaningVi là nghĩa tiếng Việt ngắn gọn, nếu có nhiều nghĩa thì ghi tối đa 3 nghĩa chính cách nhau bằng dấu chấm phẩy, kèm ghi chú trong ngoặc về loại từ hoặc sắc thái khi cần (ví dụ khiêm nhường ngữ, kính ngữ, suồng sã); example là MỘT câu ví dụ tự nhiên, đơn giản, có dùng đúng từ đó, trong ngữ cảnh phù hợp nhất với từ (đời sống hay công việc đều được, không ép vào công sở); exampleVi là bản dịch tiếng Việt của câu đó.`;

const INVALID_RESPONSE = "AI trả về dữ liệu không hợp lệ. Hãy thử lại.";
const SERVER_OVERLOADED =
  "Máy chủ AI đang quá tải, hãy thử lại sau ít phút";
const OUT_OF_FREE_QUOTA = "Hết lượt miễn phí, thử lại sau ít phút.";
const TIMEOUT_OR_NETWORK =
  "AI không phản hồi kịp hoặc lỗi mạng. Hãy thử lại sau.";
const OUT_OF_SLOTS = "Hết lượt AI hôm nay, hãy thử lại sau";
const AI_BUSY = "AI đang bận, hãy thử lại sau ít phút";
const CONFIG_KEY_ERROR =
  "API key Gemini không hợp lệ hoặc không có quyền. Kiểm tra GEMINI_API_KEY.";
const GENERIC_ERROR = "Không tạo được thẻ, hãy thử lại sau.";

export type GeneratedCard = {
  reading: string;
  meaningVi: string;
  example: string;
  exampleVi: string;
};

export type GenerateCardResult =
  | { ok: true; card: GeneratedCard }
  | { ok: false; error: string };

export type ModelSlotResult = "acquired" | "cooldown" | "exhausted";

export type GenerateCardQuota = {
  acquire: (modelId: string) => Promise<ModelSlotResult>;
  onRateLimited: (modelId: string) => Promise<void>;
};

type RequestResult =
  | { ok: true; card: GeneratedCard }
  | { ok: false; failure: GeminiFailure };

const ALLOW_ALL_QUOTA: GenerateCardQuota = {
  acquire: async () => "acquired",
  onRateLimited: async () => undefined,
};

export async function generateCard(
  word: string,
  quota: GenerateCardQuota = ALLOW_ALL_QUOTA,
): Promise<GenerateCardResult> {
  const trimmed = word.trim();

  if (!trimmed) return { ok: false, error: "Vui lòng nhập từ cần tạo." };
  if (trimmed.length > MAX_WORD_LENGTH) {
    return {
      ok: false,
      error: `Từ tối đa ${MAX_WORD_LENGTH} ký tự.`,
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      error: "Chưa cấu hình GEMINI_API_KEY trong .env.",
    };
  }

  const chain = parseModelChain(process.env.GEMINI_MODELS);
  if (!chain.ok) {
    return {
      ok: false,
      error: `Cấu hình AI chưa hợp lệ: ${chain.error}`,
    };
  }

  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastFailure: GeminiFailure | null = null;
  let attempted = false;
  let skippedByQuota = false;
  let skippedByCooldown = false;

  for (const model of chain.models) {
    if (Date.now() >= deadline) break;

    const slot = await quota.acquire(model.id);
    if (slot !== "acquired") {
      if (slot === "exhausted") skippedByQuota = true;
      else skippedByCooldown = true;
      continue;
    }

    const timeoutMs = Math.min(
      PER_MODEL_TIMEOUT_MS,
      deadline - Date.now(),
    );
    if (timeoutMs <= 0) break;

    attempted = true;
    const startedAt = Date.now();
    const result = await requestCard(trimmed, model.id, apiKey, timeoutMs);
    const elapsedMs = Date.now() - startedAt;

    if (result.ok) {
      logAttempt(model.id, null, elapsedMs);
      return result;
    }

    lastFailure = result.failure;
    logAttempt(model.id, result.failure, elapsedMs);

    if (classifyFailure(result.failure) === "stop-config") {
      return { ok: false, error: CONFIG_KEY_ERROR };
    }

    if (shouldMarkRateLimited(result.failure)) {
      await quota.onRateLimited(model.id);
    }
  }

  if (!attempted) {
    if (Date.now() >= deadline) {
      return { ok: false, error: TIMEOUT_OR_NETWORK };
    }
    return {
      ok: false,
      error:
        skippedByQuota || !skippedByCooldown ? OUT_OF_SLOTS : AI_BUSY,
    };
  }

  return {
    ok: false,
    error: lastFailure ? friendlyError(lastFailure) : GENERIC_ERROR,
  };
}

async function requestCard(
  word: string,
  model: string,
  apiKey: string,
  timeoutMs: number,
): Promise<RequestResult> {
  let response: Response;

  try {
    response = await fetch(
      `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [{ role: "user", parts: [{ text: word }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
          },
        }),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      },
    );
  } catch (error) {
    return { ok: false, failure: transportFailure(error) };
  }

  if (!response.ok) {
    return { ok: false, failure: { kind: "http", status: response.status } };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    return {
      ok: false,
      failure:
        error instanceof SyntaxError
          ? { kind: "invalid-response" }
          : transportFailure(error),
    };
  }

  const text = extractText(payload);
  const parsed = text === null ? null : parseCard(text);
  const card = parsed ? normalizeReading(parsed, word) : null;

  if (!card) return { ok: false, failure: { kind: "invalid-response" } };
  return { ok: true, card };
}

function transportFailure(error: unknown): GeminiFailure {
  if (error instanceof Error && error.name === "TimeoutError") {
    return { kind: "timeout" };
  }
  return { kind: "network" };
}

function friendlyError(failure: GeminiFailure): string {
  if (failure.status === 429) return OUT_OF_FREE_QUOTA;
  if (failure.status === 500 || failure.status === 503) {
    return SERVER_OVERLOADED;
  }
  if (failure.status === 404) {
    return "Model AI không khả dụng. Kiểm tra GEMINI_MODELS trong .env.";
  }
  if (failure.kind === "timeout" || failure.kind === "network") {
    return TIMEOUT_OR_NETWORK;
  }
  if (failure.kind === "invalid-response") return INVALID_RESPONSE;
  return GENERIC_ERROR;
}

function logAttempt(
  modelId: string,
  failure: GeminiFailure | null,
  elapsedMs: number,
): void {
  const status =
    failure === null
      ? "200"
      : failure.status !== undefined
        ? String(failure.status)
        : failure.kind;
  const line = `[gemini] ${modelId} ${status} ${elapsedMs}ms`;

  if (failure === null) {
    console.info(line);
    return;
  }
  console.warn(line);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractText(payload: unknown): string | null {
  if (!isRecord(payload)) return null;

  const candidates = payload.candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  const candidate = candidates[0];
  if (!isRecord(candidate)) return null;

  const content = candidate.content;
  if (!isRecord(content)) return null;

  const parts = content.parts;
  if (!Array.isArray(parts) || parts.length === 0) return null;

  const part = parts[0];
  if (!isRecord(part) || typeof part.text !== "string") return null;

  return part.text;
}

function parseCard(text: string): GeneratedCard | null {
  let data: unknown;
  try {
    data = JSON.parse(stripCodeFence(text));
  } catch {
    return null;
  }

  if (!isRecord(data)) return null;

  const { reading, meaningVi, example, exampleVi } = data;
  if (
    typeof reading !== "string" ||
    typeof meaningVi !== "string" ||
    typeof example !== "string" ||
    typeof exampleVi !== "string"
  ) {
    return null;
  }

  const card = {
    reading: reading.trim(),
    meaningVi: meaningVi.trim(),
    example: example.trim(),
    exampleVi: exampleVi.trim(),
  };

  if (!card.meaningVi || !card.example || !card.exampleVi) return null;
  return card;
}

function normalizeReading(
  card: GeneratedCard,
  word: string,
): GeneratedCard | null {
  if (!/[\u4E00-\u9FFF々]/.test(word)) return { ...card, reading: "" };
  return card.reading ? card : null;
}

function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}
