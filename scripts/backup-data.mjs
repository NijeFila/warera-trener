import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";

const [sourceArg = "data", destinationArg] = process.argv.slice(2);
if (!destinationArg) {
  console.error("Usage: node scripts/backup-data.mjs <data-dir> <backup-root>");
  process.exit(2);
}

const source = resolve(sourceArg);
const backupRoot = resolve(destinationArg);
const sourceStat = await stat(source).catch(() => null);
if (!sourceStat?.isDirectory()) throw new Error(`Data directory does not exist: ${source}`);

const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const destination = resolve(backupRoot, `warera-trener-${timestamp}`);
await mkdir(destination, { recursive: false });
await cp(source, destination, { recursive: true, errorOnExist: true, force: false });

const manifest = {};
for (const entry of await readdir(destination, { withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const contents = await readFile(resolve(destination, entry.name));
  manifest[entry.name] = createHash("sha256").update(contents).digest("hex");
}
await writeFile(resolve(destination, "SHA256SUMS.json"), `${JSON.stringify(manifest, null, 2)}\n`, { flag: "wx" });
console.log(JSON.stringify({ ok: true, backup: destination, source: basename(source), files: Object.keys(manifest).length }));
