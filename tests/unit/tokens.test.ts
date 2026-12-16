import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const REQUIRED_TOKENS = [
  "--surface-page", "--surface-card", "--surface-sunken", "--surface-accent",
  "--ink-strong", "--ink", "--ink-muted",
  "--accent", "--accent-ink", "--accent-border",
  "--positive", "--caution", "--danger",
  "--border", "--border-strong",
  "--radius-sm", "--radius-md", "--radius-lg", "--radius-pill",
  "--space-1", "--space-2", "--space-3", "--space-4", "--space-5", "--space-6",
  "--text-xs", "--text-sm", "--text-md", "--text-lg", "--text-xl",
];

describe("design tokens", () => {
  const css = readFileSync(new URL("../../src/styles/tokens.css", import.meta.url), "utf8");

  it("defines every token the trainer stylesheet depends on", () => {
    const missing = REQUIRED_TOKENS.filter((token) => !css.includes(`${token}:`));
    expect(missing).toEqual([]);
  });

  it("defines tokens on :root so they cascade to the whole app", () => {
    expect(css).toMatch(/:root\s*\{/);
  });
});
