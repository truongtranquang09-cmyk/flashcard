import { describe, expect, it } from "vitest";
import { normalizeEmail } from "./email";

describe("normalizeEmail", () => {
  it("bỏ khoảng trắng đầu cuối và chuyển về chữ thường", () => {
    expect(normalizeEmail("  User@Example.COM  ")).toBe("user@example.com");
  });

  it("giữ nguyên email đã chuẩn hóa", () => {
    expect(normalizeEmail("a@b.vn")).toBe("a@b.vn");
  });
});
