import { describe, expect, it } from "vitest";
import { GLOSSARY } from "./glossary";

const FORBIDDEN = ["API", "endpoint", "server", "backend", "request"];

describe("glossary", () => {
  it("covers exactly the five WarEra terms that keep a tooltip", () => {
    expect(Object.keys(GLOSSARY).sort()).toEqual(
      ["automatizacija", "maticnaRegija", "pp", "prestiz", "scrap"],
    );
  });

  it("gives every term a label and a short explanation", () => {
    for (const entry of Object.values(GLOSSARY)) {
      expect(entry.label.length).toBeGreaterThan(0);
      expect(entry.body.length).toBeGreaterThan(20);
      expect(entry.body.length).toBeLessThanOrEqual(200);
    }
  });

  it("never uses implementation jargon", () => {
    for (const entry of Object.values(GLOSSARY)) {
      for (const word of FORBIDDEN) expect(entry.body).not.toContain(word);
    }
  });
});
