import { describe, expect, it } from "vitest";
import { modelCaps, pacificDayKey } from "./gemini-quota-policy";

describe("pacificDayKey", () => {
  it("trả ngày Pacific trước và sau nửa đêm", () => {
    expect(pacificDayKey(Date.UTC(2026, 0, 15, 7, 30))).toBe("2026-01-14");
    expect(pacificDayKey(Date.UTC(2026, 0, 15, 8, 30))).toBe("2026-01-15");
  });

  it("giữ đúng ngày quanh lúc bắt đầu giờ mùa hè", () => {
    expect(pacificDayKey(Date.UTC(2026, 2, 8, 9, 30))).toBe("2026-03-08");
    expect(pacificDayKey(Date.UTC(2026, 2, 8, 10, 30))).toBe("2026-03-08");
    expect(pacificDayKey(Date.UTC(2026, 2, 9, 6, 30))).toBe("2026-03-08");
    expect(pacificDayKey(Date.UTC(2026, 2, 9, 7, 30))).toBe("2026-03-09");
  });

  it("giữ đúng ngày quanh lúc kết thúc giờ mùa hè", () => {
    expect(pacificDayKey(Date.UTC(2026, 10, 1, 8, 30))).toBe("2026-11-01");
    expect(pacificDayKey(Date.UTC(2026, 10, 1, 9, 30))).toBe("2026-11-01");
    expect(pacificDayKey(Date.UTC(2026, 10, 2, 8, 30))).toBe("2026-11-02");
  });
});

describe("modelCaps", () => {
  const model = { id: "model-a", rpm: 5, rpd: 4 };

  it("tài khoản thường chỉ dùng 70 phần trăm làm tròn xuống", () => {
    expect(modelCaps(model, false)).toEqual({ rpmCap: 3, rpdCap: 2 });
    expect(modelCaps({ id: "model-b", rpm: 13, rpd: 450 }, false)).toEqual({
      rpmCap: 9,
      rpdCap: 315,
    });
  });

  it("tài khoản demo dùng đủ hạn mức", () => {
    expect(modelCaps(model, true)).toEqual({ rpmCap: 5, rpdCap: 4 });
  });

  it("hạn mức nhỏ có thể bị làm tròn về 0 với tài khoản thường", () => {
    expect(modelCaps({ id: "model-c", rpm: 1, rpd: 1 }, false)).toEqual({
      rpmCap: 0,
      rpdCap: 0,
    });
    expect(modelCaps({ id: "model-c", rpm: 1, rpd: 1 }, true)).toEqual({
      rpmCap: 1,
      rpdCap: 1,
    });
  });
});
