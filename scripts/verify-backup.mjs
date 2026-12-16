import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";

const backup = process.argv[2] ? resolve(process.argv[2]) : null;
if (!backup) {
  console.error("Usage: node scripts/verify-backup.mjs <backup-dir>");
  process.exit(2);
}

const manifest = JSON.parse(await readFile(resolve(backup, "SHA256SUMS.json"), "utf8"));
for (const [name, expected] of Object.entries(manifest)) {
  const path = resolve(backup, name);
  const fileStat = await stat(path);
  if (!fileStat.isFile()) throw new Error(`Not a regular file: ${name}`);
  const actual = createHash("sha256").update(await readFile(path)).digest("hex");
  if (actual !== expected) throw new Error(`Checksum mismatch: ${name}`);
}
console.log(JSON.stringify({ ok: true, backup, files: Object.keys(manifest).length }));
