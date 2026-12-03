import { describe, expect, it } from "vitest";
import {
  AI_MAX_PER_DAY_PER_USER,
  AI_MAX_PER_HOUR_PER_USER,
  AI_NORMAL_SHARE,
  DEMO_AI_PER_DAY,
  DEMO_AI_PER_HOUR,
  IMPORT_MAX_PER_HOUR_PER_USER,
  LOGIN_MAX_ATTEMPTS,
  LOGIN_WINDOW_SECONDS,
  MAX_BACK_LENGTH,
  MAX_CARDS_PER_USER,
  MAX_DECKS_PER_USER,
  MAX_DECK_NAME_LENGTH,
  MAX_EXAMPLE_LENGTH,
  MAX_EXAMPLE_VI_LENGTH,
  MAX_FRONT_LENGTH,
  MAX_IMPORT_FILE_SIZE_BYTES,
  MAX_IMPORT_TOTAL_SIZE_BYTES,
  MAX_READING_LENGTH,
  REGISTER_MAX_ATTEMPTS,
  REGISTER_WINDOW_SECONDS,
  cardLengthError,
  deckNameLengthError,
} from "./limits";

describe("các hằng số giới hạn", () => {
  it("giới hạn dữ liệu mỗi tài khoản", () => {
    expect(MAX_DECKS_PER_USER).toBe(50);
    expect(MAX_CARDS_PER_USER).toBe(5000);
  });

  it("giới hạn độ dài trường", () => {
    expect(MAX_DECK_NAME_LENGTH).toBe(100);
    expect(MAX_FRONT_LENGTH).toBe(500);
    expect(MAX_READING_LENGTH).toBe(500);
    expect(MAX_BACK_LENGTH).toBe(500);
    expect(MAX_EXAMPLE_LENGTH).toBe(1000);
    expect(MAX_EXAMPLE_VI_LENGTH).toBe(1000);
  });

  it("giới hạn import", () => {
    expect(MAX_IMPORT_FILE_SIZE_BYTES).toBe(2 * 1024 * 1024);
    expect(MAX_IMPORT_TOTAL_SIZE_BYTES).toBe(3 * 1024 * 1024);
  });

  it("giới hạn tần suất", () => {
    expect(LOGIN_MAX_ATTEMPTS).toBe(10);
    expect(LOGIN_WINDOW_SECONDS).toBe(900);
    expect(REGISTER_MAX_ATTEMPTS).toBe(5);
    expect(REGISTER_WINDOW_SECONDS).toBe(3600);
    expect(AI_MAX_PER_HOUR_PER_USER).toBe(30);
    expect(AI_MAX_PER_DAY_PER_USER).toBe(100);
    expect(DEMO_AI_PER_HOUR).toBe(40);
    expect(DEMO_AI_PER_DAY).toBe(150);
    expect(AI_NORMAL_SHARE).toBe(0.7);
    expect(IMPORT_MAX_PER_HOUR_PER_USER).toBe(10);
  });
});

describe("kiểm tra độ dài", () => {
  it("chấp nhận chuỗi đúng giới hạn", () => {
    expect(deckNameLengthError("a".repeat(MAX_DECK_NAME_LENGTH))).toBeNull();
  });

  it("báo lỗi khi tên deck quá dài", () => {
    expect(deckNameLengthError("a".repeat(MAX_DECK_NAME_LENGTH + 1))).toBe(
      `Tên deck tối đa ${MAX_DECK_NAME_LENGTH} ký tự.`,
    );
  });

  it("chấp nhận thẻ có trường tùy chọn rỗng", () => {
    expect(
      cardLengthError({
        front: "a",
        reading: null,
        back: "b",
        example: null,
        exampleVi: null,
      }),
    ).toBeNull();
  });

  it("báo lỗi khi câu ví dụ quá dài", () => {
    expect(
      cardLengthError({
        front: "a",
        reading: null,
        back: "b",
        example: "a".repeat(MAX_EXAMPLE_LENGTH + 1),
        exampleVi: null,
      }),
    ).toBe(`Câu ví dụ tối đa ${MAX_EXAMPLE_LENGTH} ký tự.`);
  });
});
