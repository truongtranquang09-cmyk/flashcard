import { windowStartMs } from "./rate-limit-window";

export const GEMINI_COOLDOWN_WINDOW_SECONDS = 120;

export function cooldownWindowStartMs(nowMs: number): number {
  return windowStartMs(nowMs, GEMINI_COOLDOWN_WINDOW_SECONDS);
}
