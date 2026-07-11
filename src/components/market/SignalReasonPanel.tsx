import { formatCurrency, formatNumber, formatPercent, formatPrice, joinReasons } from "../../lib/formatters";
import type { SignalDetailResponse, TradeDetailResponse } from "../../types/telemetry";
import { Badge } from "../common/Badge";
import { EmptyState } from "../common/EmptyState";
import { Panel } from "../common/Panel";

export function SignalReasonPanel({
  signal,
  trade
}: {
  signal: SignalDetailResponse | null;
  trade: TradeDetailResponse | null;
}) {
  const payload = trade ? normalizeTradePayload(trade) : signal;
  if (!payload) {
    return (
      <Panel title="Причина входу" subtitle="Виберіть сигнал, candidate або угоду на графіку чи в таблиці.">
        <EmptyState
          title="Нічого не вибрано"
          description="Панель покаже логіку входу, математику, confirmations і деталі виходу."
        />
      </Panel>
    );
  }

  const isTrade = Boolean(trade);
  return (
    <Panel
      title={`${payload.symbol} — ${payload.side.toUpperCase()} — Score ${formatNumber(payload.score, 2)}`}
      subtitle={payload.explanation}
      actions={<Badge tone={payload.side === "long" ? "positive" : "negative"}>{payload.setupType || payload.kind}</Badge>}
    >
      <div className="detailStack">
        <section className="detailSection">
          <h4>Підтвердження</h4>
          <ul className="detailList">
            {payload.reasons.map((item: string) => <li key={item}>{item}</li>)}
          </ul>
        </section>
        <section className="detailSection">
          <h4>Нейтральні або не пройдені умови</h4>
          <p>{joinReasons(payload.missingReasons)}</p>
        </section>
        <section className="detailSection detailGrid">
          <Metric label="Entry" value={formatPrice(payload.entryPrice)} hint="Планова або фактична ціна входу." />
          <Metric label="Stop" value={formatPrice(payload.stopPrice)} hint="Рівень інвалідації сетапу." />
          <Metric label="Take" value={formatPrice(payload.targetPrice)} hint="Структурна ціль або тейк-профіт." />
          <Metric
            label="Stop %"
            value={formatPercent((payload.math?.stopPercent || 0) / 100)}
            hint="Відстань до стопа від entry."
          />
          <Metric
            label="Take %"
            value={formatPercent((payload.math?.takePercent || 0) / 100)}
            hint="Відстань до тейку від entry."
          />
          <Metric label="R:R" value={formatNumber(payload.rr, 2)} hint="Співвідношення reward до risk." />
          <Metric label="Risk" value={formatCurrency(payload.riskUsd)} hint="Максимальний ризик на угоду." />
          <Metric
            label="Notional"
            value={formatCurrency(payload.positionNotionalUsd)}
            hint="Номінал позиції з урахуванням ліміту ризику."
          />
          <Metric
            label="Fees"
            value={formatCurrency(payload.expectedFeeUsd)}
            hint="Очікувана або фактична round-trip комісія."
          />
          <Metric
            label="Expected reward"
            value={formatCurrency(payload.math?.expectedNetRewardUsd)}
            hint="Очікувана чиста нагорода після витрат."
          />
        </section>
        <section className="detailSection detailGrid">
          <Metric label="Flow" value={formatNumber(payload.flow?.flowScore, 2)} hint="Зведений напрямок мікропотоку." />
          <Metric label="Delta" value={formatNumber(payload.delta, 2)} hint="Cumulative trade delta в момент входу." />
          <Metric label="Imbalance" value={formatNumber(payload.imbalance, 2)} hint="Order-book imbalance для обраного напрямку." />
          <Metric label="Turnover" value={formatCurrency(payload.turnoverUsd, 0)} hint="24h turnover для оцінки ліквідності." />
          <Metric label="Spread" value={formatPercent(payload.spreadPct)} hint="Поточний spread на вході." />
          <Metric label="Depth" value={formatCurrency(payload.depthUsd, 0)} hint="Сумарна доступна глибина стакана." />
          <Metric
            label="Wall quality"
            value={formatNumber(payload.wallQuality, 2)}
            hint="Якість supporting/opposing wall з урахуванням persistence."
          />
          <Metric label="Regime" value={payload.h1Regime || "—"} hint="H1 market regime для сетапу." />
          <Metric
            label="Рівень"
            value={payload.supportResistanceLevel ? `${formatPrice(payload.supportResistanceLevel.price)} (${payload.supportResistanceLevel.type})` : "—"}
            hint="Support/Resistance, від якого будувався сигнал."
          />
          <Metric label="Volume spike" value={payload.volumeSpike ? "Так" : "Ні"} hint="Чи був volume spike bonus у момент входу." />
        </section>
        {isTrade && trade ? (
          <section className="detailSection detailGrid">
            <Metric label="Exit reason" value={trade.exitReason || "—"} hint="Причина закриття угоди." />
            <Metric label="Gross PnL" value={formatCurrency(trade.grossPnl)} hint="Результат до fees і slippage." />
            <Metric label="Net PnL" value={formatCurrency(trade.netPnl)} hint="Результат після всіх витрат." />
            <Metric
              label="MFE / MAE"
              value={`${formatNumber(trade.mfeR, 2)} / ${formatNumber(trade.maeR, 2)}`}
              hint="Максимальний favorable і adverse excursion у R."
            />
          </section>
        ) : null}
      </div>
    </Panel>
  );
}

function normalizeTradePayload(trade: TradeDetailResponse): SignalDetailResponse {
  const stopPercent = trade.entryPrice && trade.stopPrice
    ? Math.abs((trade.entryPrice - trade.stopPrice) / trade.entryPrice) * 100
    : 0;
  const takePercent = trade.entryPrice && trade.takePrice
    ? Math.abs((trade.takePrice - trade.entryPrice) / trade.entryPrice) * 100
    : 0;

  return {
    id: trade.signalId,
    tradeId: trade.id,
    kind: "trade",
    status: "closed",
    symbol: trade.symbol,
    timestamp: trade.openedTimestamp,
    side: trade.side,
    mode: trade.mode,
    entryPrice: trade.entryPrice,
    currentPrice: trade.exitPrice,
    stopPrice: trade.stopPrice,
    targetPrice: trade.takePrice,
    rr: trade.rr,
    score: trade.score,
    setupType: trade.setupType,
    h1Regime: trade.h1Regime,
    turnoverUsd: trade.marketContext?.turnoverUsd ?? null,
    spreadPct: trade.marketContext?.spreadPct ?? null,
    depthUsd: trade.marketContext?.depthUsd ?? null,
    expectedFeeUsd: trade.fees,
    riskUsd: null,
    positionNotionalUsd: null,
    reasons: trade.entryReasons.length ? trade.entryReasons : (trade.entryReason ? [trade.entryReason] : ["Entry executed"]),
    missingReasons: trade.exitReasons,
    confirmations: null,
    flow: trade.flow,
    delta: trade.delta,
    imbalance: trade.imbalance,
    volumeSpike: trade.volumeSpike,
    wallQuality: trade.wallQuality,
    supportResistanceLevel: trade.supportResistanceLevel,
    targetLevel: trade.targetLevel,
    math: {
      entry: trade.entryPrice,
      stop: trade.stopPrice,
      target: trade.takePrice,
      stopPercent,
      takePercent,
      rr: trade.rr,
      riskUsd: 0,
      notionalUsd: 0,
      feesUsd: trade.fees,
      expectedNetRewardUsd: trade.netPnl,
      volumeSpike: trade.volumeSpike
    },
    explanation: trade.explanations[0] || trade.entryReason || "Деталізація виконаної угоди.",
    exit: {
      exitPrice: trade.exitPrice,
      exitReason: trade.exitReason,
      grossPnl: trade.grossPnl,
      fees: trade.fees,
      netPnl: trade.netPnl,
      mfeR: trade.mfeR,
      maeR: trade.maeR,
      durationMs: trade.durationMs,
      earlyAbortReasons: trade.exitReasons,
      hypotheticalWithoutAbortPnl: trade.hypotheticalWithoutAbortPnl,
      abortValue: trade.abortValue
    }
  };
}

function Metric({
  label,
  value,
  hint
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="metricTile" title={hint}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}
