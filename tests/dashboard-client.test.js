import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  createDashboardState,
  reduceDashboardState
} from "../src/lib/telemetry-client.js";

test("dashboard keeps previous values and marks offline state on connection loss", () => {
  const ready = reduceDashboardState(createDashboardState(), {
    type: "success",
    data: { overview: { paperBalance: 1000 } },
    latencyMs: 42,
    receivedAt: 123456
  });

  const offline = reduceDashboardState(ready, {
    type: "offline",
    message: "BOT OFFLINE"
  });

  assert.equal(offline.offline, true);
  assert.equal(offline.status, "ready");
  assert.deepEqual(offline.data, ready.data);
  assert.equal(offline.lastSuccessfulAt, 123456);
});

test("dashboard production bundle does not embed the legacy auth token marker", { timeout: 120000 }, () => {
  const legacyTokenName = ["DASHBOARD", "READ", "TOKEN"].join("_");
  const tokenProbe = "TOKEN_SHOULD_NEVER_APPEAR_IN_BUNDLE";
  const command = process.platform === "win32"
    ? process.env.ComSpec || "cmd.exe"
    : "npm";
  const args = process.platform === "win32"
    ? ["/d", "/s", "/c", "npm run build"]
    : ["run", "build"];
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: {
      ...process.env,
      [legacyTokenName]: tokenProbe,
      VITE_API_BASE_URL: "https://example.trycloudflare.com"
    },
    encoding: "utf8"
  });

  assert.equal(result.status, 0, result.error?.message || result.stderr || result.stdout);

  const outputDir = path.join(process.cwd(), "dist");
  assert.equal(existsSync(outputDir), true);

  const allFiles = [];
  const stack = [outputDir];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of readdirSync(current)) {
      const fullPath = path.join(current, entry);
      const info = statSync(fullPath);
      if (info.isDirectory()) {
        stack.push(fullPath);
      } else {
        allFiles.push(fullPath);
      }
    }
  }

  const combined = allFiles
    .filter((filePath) => /\.(js|css|html)$/i.test(filePath))
    .map((filePath) => readFileSync(filePath, "utf8"))
    .join("\n");

  assert.equal(combined.includes(tokenProbe), false);
  assert.equal(combined.includes(legacyTokenName), false);
});
