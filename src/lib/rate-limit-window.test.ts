import { describe, expect, it } from "vitest";
import { extractClientIp, windowStartMs } from "./rate-limit-window";

describe("windowStartMs", () => {
  it("làm tròn xuống mốc đầu của cửa sổ 15 phút", () => {
    expect(windowStartMs(1_000_000, 15 * 60)).toBe(900_000);
  });

  it("giữ nguyên khi đúng mốc biên", () => {
    expect(windowStartMs(1_800_000, 15 * 60)).toBe(1_800_000);
  });

  it("cửa sổ một ngày bắt đầu từ nửa đêm UTC", () => {
    const noon = Date.UTC(2026, 10, 29, 13, 45, 0);
    expect(windowStartMs(noon, 24 * 60 * 60)).toBe(
      Date.UTC(2026, 10, 29, 0, 0, 0),
    );
  });
});

describe("extractClientIp", () => {
  it("lấy phần tử đầu của x-forwarded-for", () => {
    expect(extractClientIp("203.0.113.5, 10.0.0.1")).toBe("203.0.113.5");
  });

  it("trả unknown khi thiếu header", () => {
    expect(extractClientIp(null)).toBe("unknown");
  });

  it("trả unknown khi phần tử đầu rỗng", () => {
    expect(extractClientIp(" , 10.0.0.1")).toBe("unknown");
  });

  it("cắt khoảng trắng thừa", () => {
    expect(extractClientIp("  198.51.100.7  ")).toBe("198.51.100.7");
  });
});
