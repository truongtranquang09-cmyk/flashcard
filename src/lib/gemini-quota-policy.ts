import type { GeminiModel } from "./gemini-models";
import { AI_NORMAL_SHARE } from "./limits";

export const PACIFIC_TIME_ZONE = "America/Los_Angeles";

export type ModelCaps = {
  rpmCap: number;
  rpdCap: number;
};

const PACIFIC_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: PACIFIC_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function pacificDayKey(nowMs: number): string {
  let year = "";
  let month = "";
  let day = "";

  for (const part of PACIFIC_DATE_FORMATTER.formatToParts(new Date(nowMs))) {
    if (part.type === "year") year = part.value;
    if (part.type === "month") month = part.value;
    if (part.type === "day") day = part.value;
  }

  return `${year}-${month}-${day}`;
}

export function modelCaps(model: GeminiModel, isDemo: boolean): ModelCaps {
  if (isDemo) {
    return { rpmCap: model.rpm, rpdCap: model.rpd };
  }

  return {
    rpmCap: Math.floor(model.rpm * AI_NORMAL_SHARE),
    rpdCap: Math.floor(model.rpd * AI_NORMAL_SHARE),
  };
}
