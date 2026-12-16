import { describe, expect, it } from "vitest";
import { bottleneckText, marketStatusText } from "./headerStats";
import type { TrainerAdvice } from "../../domain/trainer/recommend";
import type { PlayerProfile } from "../../api/warera/types";

function profile(level: number): PlayerProfile {
  return { level } as unknown as PlayerProfile;
}

describe("marketStatusText", () => {
  it("shows progress toward the unlock level", () => {
    expect(marketStatusText(profile(4), 7)).toBe("nivo 4/7");
  });

  it("reports the market as unlocked once the level is reached", () => {
    expect(marketStatusText(profile(7), 7)).toBe("otključano");
    expect(marketStatusText(profile(10), 7)).toBe("otključano");
  });

  it("reports still-checking when the unlock level is not known yet", () => {
    expect(marketStatusText(profile(4), undefined)).toBe("još proveravam");
  });
});

describe("bottleneckText", () => {
  it("reports still-computing without advice", () => {
    expect(bottleneckText(null)).toBe("još računam");
  });

  it("reports no critical shortfall when nothing bottlenecks", () => {
    const advice = { resourceFlow: [{ itemCode: "iron", label: "gvožđe", netPerDay: 2, status: "surplus" }] } as unknown as TrainerAdvice;
    expect(bottleneckText(advice)).toBe("nema kritičnog manjka");
  });

  it("names the bottlenecked resource and its daily shortfall", () => {
    const advice = {
      resourceFlow: [{ itemCode: "steel", label: "čelik", netPerDay: -3.4, status: "bottleneck" }],
    } as unknown as TrainerAdvice;
    expect(bottleneckText(advice)).toBe("čelik −3.4/dan");
  });
});
