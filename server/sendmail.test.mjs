import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import { findSendmailBinary, sendMailWithSendmail } from "../server.mjs";

describe("sendmail fallback", () => {
  it("finds an injected absolute sendmail candidate", async () => {
    await expect(findSendmailBinary({ candidates: ["/virtual/sendmail"], exists: () => true })).resolves.toBe("/virtual/sendmail");
  });

  it("sends a sanitized multipart message through the fallback transport", async () => {
    const stdin = { end: vi.fn() };
    const child = new EventEmitter();
    child.stderr = new EventEmitter();
    child.stdin = stdin;
    const spawnImpl = vi.fn(() => {
      queueMicrotask(() => child.emit("close", 0));
      return child;
    });

    await expect(sendMailWithSendmail({
      from: "WarEra Trener <noreply@example.test>",
      to: "feedback@example.test",
      subject: "Test poruka",
      text: "Tekst",
      html: "<p>Tekst</p>",
    }, { spawnImpl, candidates: ["sendmail"] })).resolves.toBeUndefined();

    expect(spawnImpl).toHaveBeenCalledWith("sendmail", ["-t", "-i", "-f", "noreply@example.test"]);
    expect(stdin.end).toHaveBeenCalledWith(expect.stringContaining("Subject: Test poruka"));
  });
});
