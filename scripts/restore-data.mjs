import { createHash } from "node:crypto";
import { cp, mkdir, readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";

const [backupArg, destinationArg] = process.argv.slice(2);
if (!backupArg || !destinationArg) {
  console.error("Usage: node scripts/restore-data.mjs <verified-backup-dir> <new-data-dir>");
  process.exit(2);
}

const backup = resolve(backupArg);
const destination = resolve(destinationArg);
if (await stat(destination).catch(() => null)) throw new Error(`Restore destination already exists: ${destination}`);
const manifest = JSON.parse(await readFile(resolve(backup, "SHA256SUMS.json"), "utf8"));

for (const [name, expected] of Object.entries(manifest)) {
  const contents = await readFile(resolve(backup, name));
  const actual = createHash("sha256").update(contents).digest("hex");
  if (actual !== expected) throw new Error(`Checksum mismatch: ${name}`);
}

await mkdir(destination, { recursive: false });
for (const name of Object.keys(manifest)) {
  await cp(resolve(backup, name), resolve(destination, name), { errorOnExist: true, force: false });
}
console.log(JSON.stringify({ ok: true, backup, destination, files: Object.keys(manifest).length }));
