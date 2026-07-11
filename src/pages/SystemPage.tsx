import { Panel } from "../components/common/Panel";
import { formatDateTime, formatDuration } from "../lib/formatters";
import type { RuntimePayload } from "../types/telemetry";

export function SystemPage({ runtime }: { runtime: RuntimePayload }) {
  const system = runtime.system;
  return (
    <div className="pageGrid">
      <Panel title="PAPER TRADING — DEMO DATA" subtitle="NO REAL FUNDS OR LIVE ORDERS">
        <div className="systemStatusGrid">
          <Status label="Bot runtime" value={system.botOnline ? "ONLINE" : "OFFLINE"} />
          <Status label="Telemetry API" value={system.telemetryApi.status} />
          <Status label="Database" value={system.databaseConnected ? "CONNECTED" : "DISCONNECTED"} />
          <Status label="Binance REST" value={system.binanceRest.status} />
          <Status label="Binance WebSocket" value={system.binanceWebSocket.status} />
          <Status label="Bybit REST" value={system.bybitRest.status} />
          <Status label="Bybit WebSocket" value={system.bybitWebSocket.status} />
          <Status label="Symbols loaded" value={String(system.symbolsLoaded)} />
          <Status label="History loaded" value={String(system.historyLoaded)} />
          <Status label="Tickers updated" value={String(system.tickersUpdated)} />
          <Status label="Last market update" value={formatDateTime(system.lastMarketTick)} />
          <Status label="Last database write" value={formatDateTime(system.lastDatabaseWrite)} />
          <Status label="Uptime" value={formatDuration(system.uptimeMs)} />
          <Status label="Version" value={system.applicationVersion || "—"} />
          <Status label="Paper mode" value={system.mode.paperTrading ? "YES" : "NO"} />
          <Status label="Live mode" value={system.mode.liveTrading ? "YES" : "NO"} />
        </div>
      </Panel>
      <Panel title="Read-only config payload">
        <pre className="codeBlock">{JSON.stringify(runtime.publicConfig, null, 2)}</pre>
      </Panel>
    </div>
  );
}

function Status({ label, value }: { label: string; value: string }) {
  return (
    <div className="statusTile">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
