import { describe, expect, it } from "vitest";
import {
  cooldownWindowStartMs,
  GEMINI_COOLDOWN_WINDOW_SECONDS,
} from "./gemini-cooldown";

describe("cooldownWindowStartMs", () => {
  it("dùng cửa sổ cố định 120 giây", () => {
    expect(GEMINI_COOLDOWN_WINDOW_SECONDS).toBe(120);
  });

  it("làm tròn xuống mốc đầu của cửa sổ 120 giây", () => {
    expect(cooldownWindowStartMs(119_999)).toBe(0);
    expect(cooldownWindowStartMs(125_000)).toBe(120_000);
    expect(cooldownWindowStartMs(239_999)).toBe(120_000);
  });

  it("giữ nguyên khi đúng mốc biên", () => {
    expect(cooldownWindowStartMs(0)).toBe(0);
    expect(cooldownWindowStartMs(240_000)).toBe(240_000);
  });

  it("sang cửa sổ mới sau mỗi 120 giây", () => {
    expect(cooldownWindowStartMs(240_001)).toBe(240_000);
    expect(cooldownWindowStartMs(360_000)).toBe(360_000);
  });
});
