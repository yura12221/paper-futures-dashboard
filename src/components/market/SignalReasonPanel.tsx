import {
  formatCurrency,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatPercent,
  formatPrice,
  formatSignedCurrency,
  humanizeKey
} from "../../lib/formatters";
import type { SignalDetailResponse, TradeDetailResponse } from "../../types/telemetry";
import { Badge } from "../common/Badge";
import { EmptyState } from "../common/EmptyState";
import { Panel } from "../common/Panel";

type ReasonPayload = SignalDetailResponse & {
  timeline?: Array<{ label: string; timestamp: number | null; price: number | null }>;
};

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
          description="Панель покаже людське резюме входу, checklist підтверджень, ризик і таймлайн угоди."
        />
      </Panel>
    );
  }

  const narrative = buildNarrative(payload);
  const neutralFactors = payload.missingReasons.length ? payload.missingReasons : [
    payload.volumeSpike ? "Volume spike був присутній" : "Whale confirmation відсутнє",
    payload.h1Regime ? `H1 regime: ${payload.h1Regime}` : "H1 regime нейтральний"
  ];

  return (
    <Panel
      title={`${payload.symbol} — ${payload.side.toUpperCase()} — Score ${formatNumber(payload.score, 2)}`}
      subtitle={payload.setupType || payload.kind}
      actions={<Badge tone={payload.side === "long" ? "positive" : "negative"}>{payload.side === "long" ? "LONG" : "SHORT"}</Badge>}
    >
      <div className="detailStack">
        <section className="detailSection">
          <h4>Основна теза</h4>
          <p className="detailLead">{narrative}</p>
        </section>

        <section className="detailSection">
          <h4>Підтвердження</h4>
          <div className="checkList">
            {payload.reasons.map((item) => (
              <div key={item} className="checkItem positive">
                <span aria-hidden="true">✓</span>
                <div>
                  <strong>{item}</strong>
                  <p>Підтвердження було присутнє в момент входу або підтвердження candidate.</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="detailSection">
          <h4>Нейтральні фактори</h4>
          <div className="checkList">
            {neutralFactors.map((item) => (
              <div key={item} className="checkItem neutral">
                <span aria-hidden="true">•</span>
                <div>
                  <strong>{item}</strong>
                  <p>Це не скасувало вхід, але не дало додаткового бонусу до впевненості.</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="detailSection">
          <h4>Ризик</h4>
          <div className="detailGrid">
            <Metric label="Entry" value={formatPrice(payload.entryPrice)} hint="Точка входу в сетап." />
            <Metric label="Stop" value={formatPrice(payload.stopPrice)} hint="Рівень, де сетап вважається зламаним." />
            <Metric label="Target" value={formatPrice(payload.targetPrice)} hint="Структурна ціль або take profit." />
            <Metric label="RR" value={formatNumber(payload.rr, 2)} hint="Співвідношення reward до risk." />
            <Metric label="Risk USD" value={formatCurrency(payload.riskUsd ?? payload.math?.riskUsd)} hint="Максимум, який бот готовий втратити на цій угоді." />
            <Metric label="Notional" value={formatCurrency(payload.positionNotionalUsd ?? payload.math?.notionalUsd)} hint="Розмір позиції з урахуванням ліміту ризику." />
            <Metric label="Fees" value={formatCurrency(payload.expectedFeeUsd ?? payload.math?.feesUsd)} hint="Очікувані або фактичні round-trip комісії." />
            <Metric label="Expected net reward" value={formatCurrency(payload.math?.expectedNetRewardUsd)} hint="Очікувана винагорода після fees." />
          </div>
        </section>

        {"exit" in payload && payload.exit ? (
          <section className="detailSection">
            <h4>Вихід</h4>
            <div className="detailGrid">
              <Metric label="Exit reason" value={humanizeKey(payload.exit.exitReason)} hint="Причина фактичного виходу з позиції." />
              <Metric label="Gross PnL" value={formatSignedCurrency(payload.exit.grossPnl)} hint="Результат до fees і slippage." />
              <Metric label="Net PnL" value={formatSignedCurrency(payload.exit.netPnl)} hint="Кінцевий результат після всіх витрат." />
              <Metric label="MFE / MAE" value={`${formatNumber(payload.exit.mfeR, 2)}R / ${formatNumber(payload.exit.maeR, 2)}R`} hint="Максимальний favorable та adverse excursion у R." />
            </div>
          </section>
        ) : null}

        {trade ? (
          <section className="detailSection">
            <h4>Trade timeline</h4>
            <div className="timeline">
              {buildTimeline(trade).map((item) => (
                <div key={`${item.label}-${item.timestamp ?? "na"}`} className="timelineItem">
                  <div className="timelineDot" />
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                    <span>{formatDateTime(item.timestamp)} · {formatPrice(item.price)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <details className="rawDataSection">
          <summary>Сирі дані</summary>
          <div className="detailGrid">
            <Metric label="Flow score" value={formatNumber(payload.flow?.flowScore, 2)} hint="Зведений напрямок мікропотоку в точці входу." />
            <Metric label="Delta" value={formatNumber(payload.delta, 2)} hint="Trade delta біля моменту входу." />
            <Metric label="Imbalance" value={formatNumber(payload.imbalance, 2)} hint="Order-book imbalance по напряму угоди." />
            <Metric label="Spread" value={formatPercent(payload.spreadPct)} hint="Поточний spread на момент рішення." />
            <Metric label="Depth" value={formatCurrency(payload.depthUsd, 0)} hint="Ліквідність у стакані навколо входу." />
            <Metric label="Wall quality" value={formatNumber(payload.wallQuality, 2)} hint="Стійкість та корисність supporting/opposing walls." />
            <Metric label="Turnover" value={formatCurrency(payload.turnoverUsd, 0)} hint="24h оборот інструмента." />
            <Metric
              label="Level"
              value={payload.supportResistanceLevel ? `${formatPrice(payload.supportResistanceLevel.price)} (${payload.supportResistanceLevel.type})` : "—"}
              hint="Рівень, навколо якого будувався сетап."
            />
          </div>
        </details>
      </div>
    </Panel>
  );
}

function buildNarrative(payload: SignalDetailResponse): string {
  if (payload.explanation) {
    return payload.explanation;
  }

  const sideText = payload.side === "long" ? "Long" : "Short";
  const levelText = payload.supportResistanceLevel
    ? `${payload.supportResistanceLevel.type} ${formatPrice(payload.supportResistanceLevel.price)}`
    : "структурного рівня";
  const flowText = payload.flow?.flowScore != null
    ? `flow ${formatNumber(payload.flow.flowScore, 2)}`
    : "нейтрального flow";

  return `${sideText} від ${levelText}: ринок дав ознаки поглинання, ${flowText}, а до цілі залишався простір для RR ${formatNumber(payload.rr, 2)}.`;
}

function buildTimeline(trade: TradeDetailResponse): Array<{
  label: string;
  title: string;
  timestamp: number | null;
  price: number | null;
  description: string;
}> {
  const base = trade.timeline.map((item) => ({
    label: item.label,
    title: humanizeTimelineLabel(item.label),
    timestamp: item.timestamp,
    price: item.price,
    description: describeTimelineItem(item.label, trade)
  }));

  return base.length ? base : [
    {
      label: "entry",
      title: "Entry",
      timestamp: trade.openedTimestamp,
      price: trade.entryPrice,
      description: trade.entryReason || "Позиція була відкрита за виконаним сетапом."
    },
    {
      label: "exit",
      title: "Exit",
      timestamp: trade.closedTimestamp,
      price: trade.exitPrice,
      description: trade.exitReason || "Позиція була закрита."
    }
  ];
}

function humanizeTimelineLabel(value: string): string {
  const normalized = value.toLowerCase();
  if (normalized.includes("candidate")) return "Candidate created";
  if (normalized.includes("structure")) return "Structure confirmed";
  if (normalized.includes("flow")) return "Flow confirmed";
  if (normalized.includes("entry")) return "Entry";
  if (normalized.includes("favorable")) return "Maximum favorable excursion";
  if (normalized.includes("adverse")) return "Maximum adverse excursion";
  if (normalized.includes("exit")) return "Exit";
  if (normalized.includes("abort")) return "Early abort";
  return humanizeKey(value);
}

function describeTimelineItem(label: string, trade: TradeDetailResponse): string {
  const normalized = label.toLowerCase();
  if (normalized.includes("candidate")) return trade.entryReason || "Сигнал був створений і перейшов до підтвердження.";
  if (normalized.includes("structure")) return "Структура залишалась валідною біля ключового рівня.";
  if (normalized.includes("flow")) return `Flow ${formatNumber(trade.flow?.flowScore, 2)} і delta ${formatNumber(trade.delta, 2)} підтримали вхід.`;
  if (normalized.includes("entry")) return `Вхід у позицію з RR ${formatNumber(trade.rr, 2)} і score ${formatNumber(trade.score, 2)}.`;
  if (normalized.includes("favorable")) return `Максимальний MFE досягнув ${formatNumber(trade.mfeR, 2)}R.`;
  if (normalized.includes("adverse")) return `Максимальний MAE досягнув ${formatNumber(trade.maeR, 2)}R.`;
  if (normalized.includes("abort")) return `Early abort із результатом ${formatSignedCurrency(trade.actualAbortPnl)} та hypothetical ${formatSignedCurrency(trade.hypotheticalWithoutAbortPnl)}.`;
  if (normalized.includes("exit")) return `${humanizeKey(trade.exitReason)} · ${formatSignedCurrency(trade.netPnl)} за ${formatDuration(trade.durationMs)}.`;
  return humanizeKey(label);
}

function normalizeTradePayload(trade: TradeDetailResponse): ReasonPayload {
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
    },
    timeline: trade.timeline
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
