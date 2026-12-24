// Builds the existing web app as a local Node server for the desktop app.
// NITRO_PRESET=node-server only affects this build; the normal web/Lovable
// build (Cloudflare) is untouched.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const isWindows = process.platform === "win32";
// Prefer bun when available (repo lockfile), fall back to npm.
const runner = spawnSync(isWindows ? "bun.exe" : "bun", ["--version"], { shell: isWindows }).status === 0
  ? "bun"
  : "npm";

const result = spawnSync(runner, ["run", "build"], {
  cwd: root,
  stdio: "inherit",
  shell: isWindows,
  env: { ...process.env, NITRO_PRESET: "node-server" },
});
process.exit(result.status ?? 1);
