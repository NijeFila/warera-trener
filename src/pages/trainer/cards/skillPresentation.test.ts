import { describe, expect, it } from "vitest";
import { skillColorVar, skillDescription, skillIcon, skillStatusLabel } from "./skillPresentation";
import type { DisplaySkillCode } from "../../../domain/trainer/workspace";

const CODES: DisplaySkillCode[] = ["production", "energy", "companies", "management"];

describe("skillColorVar", () => {
  it("gives every skill its own CSS custom property, never a literal colour", () => {
    const vars = CODES.map(skillColorVar);
    expect(new Set(vars).size).toBe(CODES.length);
    for (const value of vars) expect(value).toMatch(/^var\(--skill-[a-z]+\)$/);
  });
});

describe("skillIcon", () => {
  it("gives every skill a distinct, non-empty icon", () => {
    const icons = CODES.map(skillIcon);
    expect(new Set(icons).size).toBe(CODES.length);
    for (const icon of icons) expect(icon.length).toBeGreaterThan(0);
  });
});

describe("skillDescription", () => {
  it("gives every skill a one-line Serbian description with no implementation jargon", () => {
    for (const code of CODES) {
      const text = skillDescription(code);
      expect(text.length).toBeGreaterThan(0);
      expect(text).not.toMatch(/\bAPI\b|endpoint|server/i);
    }
  });
});

describe("skillStatusLabel", () => {
  it("reads 'nije prioritet sada' when nothing is planned", () => {
    expect(skillStatusLabel(4, null)).toBe("nije prioritet sada");
  });

  it("reads 'diži do levela N' while still climbing toward the target", () => {
    expect(skillStatusLabel(4, 7)).toBe("diži do levela 7");
  });

  it("reads 'na planu' once the level exactly matches the target", () => {
    expect(skillStatusLabel(3, 3)).toBe("na planu, cilj je level 3");
  });

  it("reads 'iznad plana' once the level has passed a target already behind it", () => {
    expect(skillStatusLabel(5, 3)).toBe("iznad plana, cilj je level 3");
  });
});
