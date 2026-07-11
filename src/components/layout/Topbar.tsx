import { Badge } from "../common/Badge";
import { compactStatusLabel, formatDateTime, formatLatency, formatRelativeTime } from "../../lib/formatters";
import type { RuntimePayload } from "../../types/telemetry";

function SystemChip({
  label,
  value,
  tone
}: {
  label: string;
  value: string;
  tone: "neutral" | "positive" | "negative" | "warning" | "info";
}) {
  return (
    <div className={`systemChip tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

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
  const healthTone = offline ? "negative" : "positive";
  const apiHost = cloudflareUrl ? new URL(cloudflareUrl).host : "не задано";

  return (
    <header className="topbar">
      <div className="topbarTitle">
        <span className="eyebrow">Paper Trading</span>
        <div>
          <h2>Термінал paper-бота</h2>
          <p>Read-only панель для швидкої оцінки стану, позицій і причин входу.</p>
        </div>
      </div>

      <div className="topbarSummary">
        <div className="topbarHeadline">
          <Badge tone={healthTone}>{offline ? "BOT OFFLINE" : "BOT ONLINE"}</Badge>
          <span>Останнє успішне оновлення: {formatRelativeTime(lastSuccessfulAt)}</span>
          <span className="mutedText">{formatDateTime(lastSuccessfulAt, true)}</span>
        </div>

        <div className="topbarStats">
          <SystemChip label="API" value={apiHost} tone={cloudflareUrl ? "info" : "warning"} />
          <SystemChip
            label="Binance"
            value={compactStatusLabel(system?.binanceWebSocket.status)}
            tone={system?.binanceWebSocket.connected ? "positive" : "warning"}
          />
          <SystemChip
            label="Bybit"
            value={compactStatusLabel(system?.bybitWebSocket.status)}
            tone={system?.bybitWebSocket.connected ? "positive" : "warning"}
          />
          <SystemChip label="Позиції" value={String(runtime?.overview.openPositionsCount ?? 0)} tone="neutral" />
          <SystemChip label="Latency" value={formatLatency(latencyMs)} tone="info" />
        </div>
      </div>
    </header>
  );
}
