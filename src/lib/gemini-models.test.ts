import { describe, expect, it } from "vitest";
import {
  classifyFailure,
  MAX_MODEL_CHAIN_LENGTH,
  parseModelChain,
  shouldMarkRateLimited,
} from "./gemini-models";

describe("parseModelChain", () => {
  it("đọc chuỗi model đúng định dạng", () => {
    const result = parseModelChain(" model-a:4:18, model-b:13:450 ");
    expect(result).toEqual({
      ok: true,
      models: [
        { id: "model-a", rpm: 4, rpd: 18 },
        { id: "model-b", rpm: 13, rpd: 450 },
      ],
    });
  });

  it("báo lỗi khi thiếu biến hoặc chuỗi rỗng", () => {
    expect(parseModelChain(undefined).ok).toBe(false);
    expect(parseModelChain("   ").ok).toBe(false);
  });

  it("báo lỗi khi sai số trường", () => {
    expect(parseModelChain("model-a:4").ok).toBe(false);
    expect(parseModelChain("model-a:4:18:9").ok).toBe(false);
  });

  it("báo lỗi khi id rỗng", () => {
    expect(parseModelChain(":4:18")).toMatchObject({ ok: false });
  });

  it("báo lỗi khi rpm hoặc rpd không phải số nguyên dương", () => {
    expect(parseModelChain("model-a:0:18").ok).toBe(false);
    expect(parseModelChain("model-a:4:0").ok).toBe(false);
    expect(parseModelChain("model-a:-1:18").ok).toBe(false);
    expect(parseModelChain("model-a:4.5:18").ok).toBe(false);
    expect(parseModelChain("model-a:abc:18").ok).toBe(false);
  });

  it("báo lỗi khi vượt quá số model tối đa", () => {
    const chain = Array.from(
      { length: MAX_MODEL_CHAIN_LENGTH + 1 },
      (_, index) => `model-${index}:1:1`,
    ).join(",");
    expect(parseModelChain(chain).ok).toBe(false);
  });

  it("chấp nhận đúng số model tối đa", () => {
    const chain = Array.from(
      { length: MAX_MODEL_CHAIN_LENGTH },
      (_, index) => `model-${index}:1:1`,
    ).join(",");
    expect(parseModelChain(chain).ok).toBe(true);
  });

  it("báo lỗi khi một model bị lặp", () => {
    expect(parseModelChain("model-a:4:18,model-a:4:18").ok).toBe(false);
  });
});

describe("classifyFailure", () => {
  it("dừng ngay khi lỗi xác thực hoặc quyền", () => {
    expect(classifyFailure({ kind: "http", status: 401 })).toBe("stop-config");
    expect(classifyFailure({ kind: "http", status: 403 })).toBe("stop-config");
  });

  it("chuyển model với lỗi hạn mức, không tìm thấy, yêu cầu sai và lỗi máy chủ", () => {
    for (const status of [400, 404, 429, 500, 503]) {
      expect(classifyFailure({ kind: "http", status })).toBe("next-model");
    }
  });

  it("chuyển model với timeout, lỗi mạng và phản hồi không hợp lệ", () => {
    expect(classifyFailure({ kind: "timeout" })).toBe("next-model");
    expect(classifyFailure({ kind: "network" })).toBe("next-model");
    expect(classifyFailure({ kind: "invalid-response" })).toBe("next-model");
  });
});

describe("shouldMarkRateLimited", () => {
  it("đánh dấu cooldown khi hết hạn mức, máy chủ lỗi, timeout hoặc lỗi mạng", () => {
    for (const status of [429, 500, 503]) {
      expect(shouldMarkRateLimited({ kind: "http", status })).toBe(true);
    }
    expect(shouldMarkRateLimited({ kind: "timeout" })).toBe(true);
    expect(shouldMarkRateLimited({ kind: "network" })).toBe(true);
  });

  it("không đánh dấu cooldown với lỗi yêu cầu, không tìm thấy hoặc dữ liệu sai", () => {
    for (const status of [400, 401, 403, 404]) {
      expect(shouldMarkRateLimited({ kind: "http", status })).toBe(false);
    }
    expect(shouldMarkRateLimited({ kind: "invalid-response" })).toBe(false);
  });
});
