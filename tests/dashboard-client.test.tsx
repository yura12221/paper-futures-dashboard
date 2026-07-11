import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createDashboardState, reduceDashboardState } from "../src/lib/telemetry-client";
import { createChartMarkers } from "../src/lib/market-markers";
import { SignalReasonPanel } from "../src/components/market/SignalReasonPanel";
import { EmptyState } from "../src/components/common/EmptyState";

test("dashboard keeps previous values and marks offline state on connection loss", () => {
  const ready = reduceDashboardState(createDashboardState(), {
    type: "success",
    runtime: {
      health: {} as never,
      overview: {} as never,
      positions: [],
      trades: { items: [], total: 0, limit: 0, offset: 0, mode: "all" },
      candidates: { active: [], recent: [] },
      rejectedSignals: { items: [] },
      earlyAborts: { items: [], summary: {} as never },
      equity: {} as never,
      publicConfig: {} as never,
      system: {} as never,
      marketSummary: { items: [], total: 0, updatedAt: null },
      analyticsSummary: {} as never,
      updatedAt: 123
    },
    analytics: {
      summary: {} as never,
      pnlBySymbol: [],
      pnlBySetupType: [],
      pnlByExitReason: [],
      pnlByH1Regime: [],
      winRateByScoreBucket: [],
      expectancyByScoreBucket: [],
      winRateByHour: [],
      pnlByWeekday: [],
      abortValueBySetupType: [],
      abortValueByMaeBucket: [],
      abortValueBySymbol: []
    },
    marketList: { items: [], total: 0, updatedAt: null },
    latencyMs: 42,
    receivedAt: 123456
  });

  const offline = reduceDashboardState(ready, {
    type: "offline",
    message: "BOT OFFLINE"
  });

  assert.equal(offline.offline, true);
  assert.equal(offline.status, "ready");
  assert.equal(offline.runtime, ready.runtime);
  assert.equal(offline.lastSuccessfulAt, 123456);
});

test("markers transformation maps entries exits and rejected layers", () => {
  const markers = createChartMarkers({
    symbol: "BTCUSDT",
    entries: [{ id: "entry-1", time: 1, price: 100, type: "entry", label: "LONG", side: "long", linkedSignalId: "signal:1", linkedTradeId: null }],
    exits: [{ id: "exit-1", time: 2, price: 101, type: "take_profit", label: "TP", side: "long", linkedSignalId: "signal:1", linkedTradeId: "trade-1" }],
    candidates: [{ id: "candidate-1", time: 3, price: 99, type: "rejected", label: "R", side: "short", linkedSignalId: "signal:2", linkedTradeId: null }],
    supportResistance: [],
    liquidity: [],
    walls: []
  }, {
    entries: true,
    exits: true,
    supportResistance: false,
    liquidity: false,
    walls: false,
    candidates: true,
    rejected: true,
    volume: true
  });

  assert.equal(markers.length, 3);
  assert.equal(markers[0].shape, "arrowUp");
  assert.equal(markers[1].text, "TP");
  assert.equal(markers[2].text, "R");
});

test("entry reason panel renders explanation text", () => {
  const html = renderToStaticMarkup(
    <SignalReasonPanel
      signal={{
        id: "signal:1",
        tradeId: null,
        kind: "candidate",
        status: "candidate_active",
        symbol: "BTCUSDT",
        timestamp: 0,
        side: "long",
        mode: "paper",
        entryPrice: 100,
        currentPrice: 101,
        stopPrice: 99,
        targetPrice: 103,
        rr: 3,
        score: 7.4,
        setupType: "trend_pullback",
        h1Regime: "TREND",
        turnoverUsd: 100000000,
        spreadPct: 0.001,
        depthUsd: 200000,
        expectedFeeUsd: 1.2,
        riskUsd: 10,
        positionNotionalUsd: 2500,
        reasons: ["Support утриманий", "Positive cumulative delta"],
        missingReasons: ["Whale trade відсутній"],
        confirmations: null,
        flow: { imbalance: 0.5, tradeDelta: 0.6, flowScore: 0.7, aggressiveBias: 0.2 },
        delta: 0.6,
        imbalance: 0.5,
        volumeSpike: false,
        wallQuality: 0.72,
        supportResistanceLevel: { price: 100, type: "support" },
        targetLevel: { price: 103, type: "resistance" },
        math: {
          entry: 100,
          stop: 99,
          target: 103,
          stopPercent: 1,
          takePercent: 3,
          rr: 3,
          riskUsd: 10,
          notionalUsd: 2500,
          feesUsd: 1.2,
          expectedNetRewardUsd: 28,
          volumeSpike: false
        },
        explanation: "Відскок від support із підтвердженням агресивного buy flow",
        exit: null
      }}
      trade={null}
    />
  );

  assert.match(html, /Відскок від support/i);
  assert.match(html, /Positive cumulative delta/i);
});

test("empty state render keeps accessible copy for offline and empty widgets", () => {
  const html = renderToStaticMarkup(<EmptyState title="BOT OFFLINE" description="Дані не очищені, reconnect триває." />);
  assert.match(html, /BOT OFFLINE/);
  assert.match(html, /reconnect/i);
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

  const allFiles: string[] = [];
  const stack = [outputDir];
  while (stack.length) {
    const current = stack.pop();
    if (!current) continue;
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
