import { Panel } from "../components/common/Panel";
import { formatDateTime, formatDuration } from "../lib/formatters";
import type { RuntimePayload } from "../types/telemetry";

export function SystemPage({
  runtime,
  cloudflareUrl
}: {
  runtime: RuntimePayload;
  cloudflareUrl: string;
}) {
  const system = runtime.system;
  const items = [
    { label: "Trading bot", status: system.botOnline ? "online" : "offline", meta: system.botOnline ? "runtime active" : "runtime missing" },
    { label: "Telemetry", status: system.telemetryApi.status, meta: system.databaseConnected ? "read-only API active" : "database disconnected" },
    { label: "Database", status: system.databaseConnected ? "connected" : "disconnected", meta: `last write ${formatDateTime(system.lastDatabaseWrite, true)}` },
    { label: "Binance REST", status: system.binanceRest.status, meta: formatDateTime(system.lastMarketTick, true) },
    { label: "Binance WS", status: system.binanceWebSocket.status, meta: formatDateTime(system.binanceWebSocket.lastEventAt, true) },
    { label: "Bybit REST", status: system.bybitRest.status, meta: formatDateTime(system.lastMarketTick, true) },
    { label: "Bybit WS", status: system.bybitWebSocket.status, meta: formatDateTime(system.bybitWebSocket.lastEventAt, true) },
    { label: "Cloudflare", status: cloudflareUrl ? "active" : "missing", meta: cloudflareUrl || "no tunnel url" },
    { label: "GitHub Pages", status: "public", meta: "dashboard hosted separately" }
  ];

  return (
    <div className="pageGrid">
      <Panel title="PAPER TRADING — DEMO DATA" subtitle="NO REAL FUNDS OR LIVE ORDERS">
        <div className="systemBanner">
          <strong>PAPER TRADING — DEMO DATA</strong>
          <span>NO REAL FUNDS OR LIVE ORDERS</span>
        </div>

        <div className="statusList">
          {items.map((item) => (
            <div key={item.label} className="statusRow">
              <div className={`statusDot ${toneFromStatus(item.status)}`} aria-hidden="true" />
              <div className="statusLabel">
                <strong>{item.label}</strong>
                <span>{item.meta}</span>
              </div>
              <div className="statusValue">
                <strong>{item.status}</strong>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <section className="gridTwo">
        <Panel title="Runtime facts">
          <div className="systemFactsGrid">
            <Fact label="Symbols loaded" value={String(system.symbolsLoaded)} />
            <Fact label="History loaded" value={String(system.historyLoaded)} />
            <Fact label="Tickers updated" value={String(system.tickersUpdated)} />
            <Fact label="Last market update" value={formatDateTime(system.lastMarketTick)} />
            <Fact label="Last database write" value={formatDateTime(system.lastDatabaseWrite)} />
            <Fact label="Uptime" value={formatDuration(system.uptimeMs)} />
            <Fact label="Version" value={system.applicationVersion || "—"} />
            <Fact label="Paper / Live" value={`${system.mode.paperTrading ? "paper" : "—"} / ${system.mode.liveTrading ? "live" : "off"}`} />
          </div>
        </Panel>

        <Panel title="Read-only config">
          <pre className="codeBlock">{JSON.stringify(runtime.publicConfig, null, 2)}</pre>
        </Panel>
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="systemFact">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function toneFromStatus(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized.includes("online") || normalized.includes("connected") || normalized.includes("active") || normalized.includes("public")) {
    return "positive";
  }
  if (normalized.includes("warning") || normalized.includes("degraded") || normalized.includes("reconnect")) {
    return "warning";
  }
  return normalized.includes("off") || normalized.includes("disconnect") || normalized.includes("error") ? "negative" : "info";
}
