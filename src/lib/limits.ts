export const MAX_DECKS_PER_USER = 50;
export const MAX_CARDS_PER_USER = 5000;

export const MAX_DECK_NAME_LENGTH = 100;
export const MAX_FRONT_LENGTH = 500;
export const MAX_READING_LENGTH = 500;
export const MAX_BACK_LENGTH = 500;
export const MAX_EXAMPLE_LENGTH = 1000;
export const MAX_EXAMPLE_VI_LENGTH = 1000;

export const MAX_IMPORT_FILE_SIZE_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_TOTAL_SIZE_BYTES = 3 * 1024 * 1024;
export const MAX_IMPORT_FILE_SIZE_MB = 2;
export const MAX_IMPORT_TOTAL_SIZE_MB = 3;

export const LOGIN_MAX_ATTEMPTS = 10;
export const LOGIN_WINDOW_SECONDS = 15 * 60;
export const REGISTER_MAX_ATTEMPTS = 5;
export const REGISTER_WINDOW_SECONDS = 60 * 60;
export const AI_MAX_PER_HOUR_PER_USER = 30;
export const AI_MAX_PER_DAY_PER_USER = 100;
export const DEMO_AI_PER_HOUR = 40;
export const DEMO_AI_PER_DAY = 150;
export const AI_NORMAL_SHARE = 0.7;
export const IMPORT_MAX_PER_HOUR_PER_USER = 10;
export const RATE_LIMIT_ONE_HOUR_SECONDS = 60 * 60;
export const RATE_LIMIT_ONE_DAY_SECONDS = 24 * 60 * 60;
export const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000;
export const GEMINI_QUOTA_RETENTION_MS = 48 * 60 * 60 * 1000;

export type CardTextFields = {
  front: string;
  reading: string | null;
  back: string;
  example: string | null;
  exampleVi: string | null;
};

export function deckNameLengthError(name: string): string | null {
  if (name.length > MAX_DECK_NAME_LENGTH) {
    return `Tên deck tối đa ${MAX_DECK_NAME_LENGTH} ký tự.`;
  }
  return null;
}

export function cardLengthError(fields: CardTextFields): string | null {
  if (fields.front.length > MAX_FRONT_LENGTH) {
    return `Mặt trước tối đa ${MAX_FRONT_LENGTH} ký tự.`;
  }
  if (fields.reading !== null && fields.reading.length > MAX_READING_LENGTH) {
    return `Cách đọc tối đa ${MAX_READING_LENGTH} ký tự.`;
  }
  if (fields.back.length > MAX_BACK_LENGTH) {
    return `Nghĩa tiếng Việt tối đa ${MAX_BACK_LENGTH} ký tự.`;
  }
  if (fields.example !== null && fields.example.length > MAX_EXAMPLE_LENGTH) {
    return `Câu ví dụ tối đa ${MAX_EXAMPLE_LENGTH} ký tự.`;
  }
  if (
    fields.exampleVi !== null &&
    fields.exampleVi.length > MAX_EXAMPLE_VI_LENGTH
  ) {
    return `Nghĩa câu ví dụ tối đa ${MAX_EXAMPLE_VI_LENGTH} ký tự.`;
  }
  return null;
}
