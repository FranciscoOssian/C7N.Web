#!/usr/bin/env node
/**
 * One-shot verification: builds (if needed), starts the mock API + the production server, runs the
 * browser smoke test, then stops everything.  Usage: npm run verify   (exit code 1 on failure)
 *
 * NEXT_PUBLIC_API_URL is inlined at build time, so the mock listens on the port found in .env.local
 * (falls back to .env.example). Rebuild after changing it.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const WEB_PORT = process.env.VERIFY_WEB_PORT ?? "3111";
const isWin = process.platform === "win32";
const npx = isWin ? "npx.cmd" : "npx";

function apiPort() {
  for (const f of [".env.local", ".env", ".env.example"]) {
    if (!existsSync(f)) continue;
    const m = readFileSync(f, "utf8").match(/^NEXT_PUBLIC_API_URL=https?:\/\/[^:\s]+:(\d+)/m);
    if (m) return m[1];
  }
  return "5000";
}
const API_PORT = apiPort();

if (!existsSync(".next/BUILD_ID")) {
  console.log("[verify] no build found, running `next build`...");
  const r = spawnSync(npx, ["next", "build"], { stdio: "inherit", shell: isWin });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const children = [];
const start = (cmd, args, env = {}) => {
  const c = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...env }, shell: isWin });
  c.stdout.on("data", () => {});
  c.stderr.on("data", () => {});
  children.push(c);
  return c;
};
const stopAll = () => children.forEach((c) => c.kill());
process.on("exit", stopAll);
process.on("SIGINT", () => process.exit(130));

async function waitFor(url, label) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).status < 500) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  console.error(`[verify] ${label} did not start (${url})`);
  process.exit(1);
}

start("node", ["tools/mock-api/server.mjs"], { MOCK_PORT: API_PORT });
start(npx, ["next", "start", "-p", WEB_PORT]);
await waitFor(`http://localhost:${API_PORT}/nodes`, "mock API");
await waitFor(`http://localhost:${WEB_PORT}/en`, "web app");

const smoke = spawnSync("node", ["tools/verify/smoke.mjs"], {
  stdio: "inherit",
  env: { ...process.env, WEB_URL: `http://localhost:${WEB_PORT}`, API_URL: `http://localhost:${API_PORT}` },
});
stopAll();
process.exit(smoke.status ?? 1);
