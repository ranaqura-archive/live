// Thin wrapper around the `cf` CLI for D1 so the database id lives only in cloudflare.config.ts.
//   node scripts/d1.mjs migrate [--remote]   apply pending migrations (local by default)
//   node scripts/d1.mjs seed   [--remote]    apply db/seed.sql once (tracked in the d1_seeds table)
//   node scripts/d1.mjs import  [--remote]   apply db/import/*.sql once (tracked in the d1_imports table)
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [operation = "migrate", ...flags] = process.argv.slice(2);
const remote = flags.includes("--remote");

const config = readFileSync(resolve(root, "cloudflare.config.ts"), "utf8");
const id = config.match(/bindings\.d1\(\{[^}]*id:\s*"([^"]+)"/)?.[1];
if (!id) {
  console.error("D1 database id not found in cloudflare.config.ts");
  process.exit(1);
}
if (remote && id.startsWith("8f1c2a3e")) {
  console.error("Replace the placeholder D1 id in cloudflare.config.ts before touching the remote database.");
  process.exit(1);
}

const TRACKED = {
  seed: { dir: "db", pattern: "db/seed.sql", table: "d1_seeds" },
  import: { dir: "db/import", pattern: "db/import/*.sql", table: "d1_imports" },
};

const args = ["cf", "d1", "migrations", "apply", id];
if (operation in TRACKED) {
  const { dir, pattern, table } = TRACKED[operation];
  args.push("--dir", dir, "--pattern", pattern, "--table", table);
} else if (operation !== "migrate") {
  console.error(`Unknown operation: ${operation}`);
  process.exit(1);
}
// The cf CLI talks to the real database by default; only the local simulation needs a flag.
// Other flags are passed through (e.g. `-- --dry-run`).
if (!remote) args.push("--local");
args.push(...flags.filter((f) => f !== "--remote"));

const result = spawnSync("npx", args, { stdio: "inherit", shell: true, cwd: root });
process.exit(result.status ?? 1);
