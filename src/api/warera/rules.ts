import { wareraGet } from "./client";
import type { GameConfigResponse } from "./types";

export async function fetchRules(signal?: AbortSignal) {
  return wareraGet<GameConfigResponse>("gameConfig.getGameConfig", {}, { signal });
}
