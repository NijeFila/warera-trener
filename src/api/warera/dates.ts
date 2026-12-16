import { wareraGet } from "./client";
import type { GameDatesResponse } from "./types";

export async function fetchDates(signal?: AbortSignal) {
  return wareraGet<GameDatesResponse>("gameConfig.getDates", {}, { signal });
}
