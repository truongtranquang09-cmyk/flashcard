import { describe, expect, it } from "vitest";
import { isValidEmail, isValidPassword } from "./validation";

describe("isValidEmail", () => {
  it("chấp nhận email đúng dạng cơ bản", () => {
    expect(isValidEmail("user@example.com")).toBe(true);
    expect(isValidEmail("  User@Example.COM  ")).toBe(true);
    expect(isValidEmail("a@b.vn")).toBe(true);
  });

  it("từ chối email sai dạng", () => {
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("user@example")).toBe(false);
    expect(isValidEmail("user example.com")).toBe(false);
    expect(isValidEmail("@example.com")).toBe(false);
    expect(isValidEmail("user@")).toBe(false);
  });

  it("giới hạn độ dài email tối đa 254 ký tự", () => {
    expect(isValidEmail(`${"a".repeat(242)}@example.com`)).toBe(true);
    expect(isValidEmail(`${"a".repeat(243)}@example.com`)).toBe(false);
  });
});

describe("isValidPassword", () => {
  it("chấp nhận mật khẩu từ 8 đến 72 ký tự", () => {
    expect(isValidPassword("12345678")).toBe(true);
    expect(isValidPassword("a".repeat(72))).toBe(true);
  });

  it("từ chối mật khẩu quá ngắn hoặc quá dài", () => {
    expect(isValidPassword("")).toBe(false);
    expect(isValidPassword("1234567")).toBe(false);
    expect(isValidPassword("a".repeat(73))).toBe(false);
  });
});
