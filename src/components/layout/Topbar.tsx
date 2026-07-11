import { Badge } from "../common/Badge";
import { compactStatusLabel, formatDateTime } from "../../lib/formatters";
import type { RuntimePayload } from "../../types/telemetry";

export function Topbar({
  runtime,
  offline,
  latencyMs,
  lastSuccessfulAt,
  cloudflareUrl
}: {
  runtime: RuntimePayload | null;
  offline: boolean;
  latencyMs: number | null;
  lastSuccessfulAt: number | null;
  cloudflareUrl: string;
}) {
  const system = runtime?.system;
  return (
    <header className="topbar">
      <div className="topbarTitle">
        <span className="eyebrow">PAPER TRADING</span>
        <h2>DEMO DATA</h2>
        <p>NO REAL FUNDS OR LIVE ORDERS</p>
      </div>
      <div className="topbarStats">
        <Badge tone={offline ? "negative" : "positive"}>{offline ? "BOT OFFLINE" : "BOT ONLINE"}</Badge>
        <Badge tone={cloudflareUrl ? "info" : "warning"}>{cloudflareUrl ? "API ACTIVE" : "API URL MISSING"}</Badge>
        <Badge tone={system?.binanceWebSocket.connected ? "positive" : "warning"}>
          Binance {compactStatusLabel(system?.binanceWebSocket.status)}
        </Badge>
        <Badge tone={system?.bybitWebSocket.connected ? "positive" : "warning"}>
          Bybit {compactStatusLabel(system?.bybitWebSocket.status)}
        </Badge>
        <Badge tone="neutral">Позиції {runtime?.overview.openPositionsCount ?? 0}</Badge>
        <Badge tone="neutral">Латентність {latencyMs != null ? `${latencyMs} мс` : "—"}</Badge>
        <Badge tone="neutral">Оновлення {formatDateTime(lastSuccessfulAt, true)}</Badge>
      </div>
    </header>
  );
}
