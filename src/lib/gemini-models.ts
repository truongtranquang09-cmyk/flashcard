export const MIN_MODEL_CHAIN_LENGTH = 1;
export const MAX_MODEL_CHAIN_LENGTH = 6;

export type GeminiModel = {
  id: string;
  rpm: number;
  rpd: number;
};

export type ModelChainResult =
  | { ok: true; models: GeminiModel[] }
  | { ok: false; error: string };

export type GeminiFailureKind =
  | "http"
  | "timeout"
  | "network"
  | "invalid-response";

export type GeminiFailure = {
  kind: GeminiFailureKind;
  status?: number;
};

export type FailureAction = "next-model" | "stop-config";

export function parseModelChain(raw: string | undefined): ModelChainResult {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) {
    return { ok: false, error: "Thiếu biến môi trường GEMINI_MODELS." };
  }

  const parts = trimmed.split(",").map((part) => part.trim());
  if (
    parts.length < MIN_MODEL_CHAIN_LENGTH ||
    parts.length > MAX_MODEL_CHAIN_LENGTH
  ) {
    return {
      ok: false,
      error: `GEMINI_MODELS phải có từ ${MIN_MODEL_CHAIN_LENGTH} đến ${MAX_MODEL_CHAIN_LENGTH} model.`,
    };
  }

  const models: GeminiModel[] = [];
  const seen = new Set<string>();

  for (const part of parts) {
    const segments = part.split(":");
    if (segments.length !== 3) {
      return {
        ok: false,
        error: `Mục "${part}" trong GEMINI_MODELS không đúng định dạng id:rpm:rpd.`,
      };
    }

    const id = segments[0].trim();
    const rpmRaw = segments[1].trim();
    const rpdRaw = segments[2].trim();

    if (!id) {
      return {
        ok: false,
        error: "Mỗi model trong GEMINI_MODELS phải có id không rỗng.",
      };
    }

    if (!isPositiveInteger(rpmRaw) || !isPositiveInteger(rpdRaw)) {
      return {
        ok: false,
        error: `Model "${id}" trong GEMINI_MODELS phải có rpm và rpd là số nguyên dương.`,
      };
    }

    if (seen.has(id)) {
      return {
        ok: false,
        error: `Model "${id}" xuất hiện nhiều lần trong GEMINI_MODELS.`,
      };
    }

    seen.add(id);
    models.push({ id, rpm: Number(rpmRaw), rpd: Number(rpdRaw) });
  }

  return { ok: true, models };
}

export function classifyFailure(failure: GeminiFailure): FailureAction {
  if (failure.kind === "http") {
    return failure.status === 401 || failure.status === 403
      ? "stop-config"
      : "next-model";
  }
  return "next-model";
}

export function shouldMarkRateLimited(failure: GeminiFailure): boolean {
  if (failure.kind === "timeout" || failure.kind === "network") return true;
  if (failure.kind !== "http") return false;
  return (
    failure.status === 429 ||
    failure.status === 500 ||
    failure.status === 503
  );
}

function isPositiveInteger(value: string): boolean {
  return /^\d+$/.test(value) && Number(value) > 0;
}
