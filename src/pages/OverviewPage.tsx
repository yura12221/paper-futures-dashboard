import { KpiCard } from "../components/common/KpiCard";
import { Panel } from "../components/common/Panel";
import { TrendChart } from "../components/charts/StatCharts";
import { DataTable } from "../components/common/DataTable";
import { Badge } from "../components/common/Badge";
import {
  formatCurrency,
  formatDateTime,
  formatLatency,
  formatNumber,
  formatPercent,
  formatPrice,
  formatRelativeTime,
  formatSignedCurrency
} from "../lib/formatters";
import type { RuntimePayload } from "../types/telemetry";

function SecondaryMetric({
  label,
  value,
  tone = "neutral"
}: {
  label: string;
  value: string;
  tone?: "neutral" | "positive" | "negative" | "warning" | "info";
}) {
  return (
    <div className={`secondaryMetric tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function OverviewPage({
  runtime,
  offline,
  latencyMs,
  onSelectSignal,
  onSelectTrade
}: {
  runtime: RuntimePayload;
  offline: boolean;
  latencyMs: number | null;
  onSelectSignal: (signalId: string) => void;
  onSelectTrade: (tradeId: string) => void;
}) {
  const overview = runtime.overview;
  const recentTrades = runtime.trades.items.slice(-6).reverse();
  const recentPositions = runtime.positions.slice(0, 5);
  const recentCandidates = runtime.candidates.active.slice(0, 5);
  const lastTrade = recentTrades[0];

  return (
    <div className="pageGrid overviewPage">
      <section className="kpiGrid kpiGridPrimary">
        <KpiCard label="Equity" value={formatCurrency(overview.equity)} delta={formatSignedCurrency(overview.unrealizedPnl)} tooltip="Баланс з урахуванням відкритих позицій." tone="info" />
        <KpiCard label="Net PnL" value={formatSignedCurrency(overview.netPnl)} delta={formatSignedCurrency(overview.realizedPnl)} tooltip="Сумарний чистий результат у поточному paper-циклі." tone={overview.netPnl >= 0 ? "positive" : "negative"} />
        <KpiCard label="PnL сьогодні" value={formatSignedCurrency(overview.pnlToday)} tooltip="Чистий результат за поточну локальну добу." tone={overview.pnlToday >= 0 ? "positive" : "negative"} />
        <KpiCard label="Unrealized PnL" value={formatSignedCurrency(overview.unrealizedPnl)} tooltip="Поточний плаваючий результат по відкритих позиціях." tone={overview.unrealizedPnl >= 0 ? "positive" : "negative"} />
        <KpiCard label="Total fees" value={formatCurrency(overview.totalFees)} tooltip="Усі сплачені комісії в цьому тестовому циклі." tone="warning" />
        <KpiCard label="Win rate" value={formatPercent(overview.winRate)} tooltip="Частка прибуткових завершених угод." tone="positive" />
        <KpiCard label="Max drawdown" value={formatPercent(overview.maxDrawdown)} tooltip="Найглибша просадка equity у поточному циклі." tone="warning" />
        <KpiCard label="Open positions" value={String(overview.openPositionsCount)} tooltip="Скільки paper-позицій відкрито зараз." tone="info" />
      </section>

      <section className="secondaryMetricsGrid">
        <SecondaryMetric label="Profit factor" value={formatNumber(overview.profitFactor, 2)} tone="neutral" />
        <SecondaryMetric label="Expectancy" value={formatSignedCurrency(overview.expectancy)} tone={overview.expectancy >= 0 ? "positive" : "negative"} />
        <SecondaryMetric label="Candidates" value={String(overview.candidatesCount)} tone="warning" />
        <SecondaryMetric label="Average trade" value={formatSignedCurrency((overview.netPnl || 0) / Math.max(overview.totalTrades || 1, 1))} tone="neutral" />
        <SecondaryMetric label="Average MFE / MAE" value={`${formatNumber(runtime.analyticsSummary.averageMfe, 2)} / ${formatNumber(runtime.analyticsSummary.averageMae, 2)}`} tone="info" />
      </section>

      <section className="overviewHero">
        <Panel title="Equity curve" subtitle="Головний контрольний графік: чи тримає бот стабільну криву результату.">
          <TrendChart data={runtime.equity.equityCurve} color="#7cc7ff" currency height={360} />
        </Panel>

        <Panel title="Зараз" subtitle="Швидка відповідь на питання: бот онлайн, що відкрито, коли був останній апдейт.">
          <div className="nowPanel">
            <div className="nowStatus">
              <Badge tone={offline ? "negative" : "positive"}>{offline ? "BOT OFFLINE" : "BOT ONLINE"}</Badge>
              <span>Оновлено {formatRelativeTime(runtime.updatedAt)}</span>
            </div>
            <div className="nowMetrics">
              <SecondaryMetric label="Open positions" value={String(overview.openPositionsCount)} tone="info" />
              <SecondaryMetric label="Active candidates" value={String(runtime.candidates.active.length)} tone="warning" />
              <SecondaryMetric label="Last trade" value={lastTrade ? formatSignedCurrency(lastTrade.netPnl) : "—"} tone={lastTrade && lastTrade.netPnl < 0 ? "negative" : "positive"} />
              <SecondaryMetric label="Last market update" value={formatRelativeTime(runtime.system.lastMarketTick)} tone="info" />
              <SecondaryMetric label="API latency" value={formatLatency(latencyMs)} tone="info" />
              <SecondaryMetric label="Paper mode" value={runtime.system.mode.liveTrading ? "ERROR" : "SAFE"} tone={runtime.system.mode.liveTrading ? "negative" : "positive"} />
            </div>
            <div className="nowMeta">
              <div>
                <span>Остання завершена угода</span>
                <strong>{lastTrade ? `${lastTrade.symbol} · ${lastTrade.exitReason || "exit"}` : "Поки немає"}</strong>
              </div>
              <div>
                <span>Час останньої угоди</span>
                <strong>{formatDateTime(overview.lastTradeTimestamp, true)}</strong>
              </div>
            </div>
          </div>
        </Panel>
      </section>

      <section className="gridThree">
        <Panel title="Відкриті позиції" subtitle="Що зараз тримає бот і де поточний PnL.">
          <DataTable
            rowKey={(row) => row.id}
            rows={recentPositions}
            onRowClick={(row) => onSelectSignal(row.signalId)}
            emptyTitle="Зараз відкритих позицій немає"
            emptyDescription="Бот продовжує сканувати ринок. Коли з'явиться валідний сетап, позиція з'явиться тут."
            columns={[
              {
                key: "symbol",
                label: "Інструмент",
                sticky: true,
                render: (row) => (
                  <div className="symbolCell">
                    <strong>{row.symbol}</strong>
                    <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side === "long" ? "LONG" : "SHORT"}</Badge>
                  </div>
                )
              },
              { key: "entry", label: "Entry", align: "right", render: (row) => formatPrice(row.entryPrice), sortValue: (row) => row.entryPrice },
              { key: "current", label: "Current", align: "right", render: (row) => formatPrice(row.currentPrice), sortValue: (row) => row.currentPrice },
              { key: "rr", label: "RR", align: "right", render: (row) => formatNumber(row.rr, 2), sortValue: (row) => row.rr },
              { key: "net", label: "Net PnL", align: "right", render: (row) => <span className="metricPrimary">{formatSignedCurrency(row.netPnl)}</span>, sortValue: (row) => row.netPnl }
            ]}
            renderCard={(row) => (
              <>
                <div className="mobileCardHeader">
                  <div>
                    <strong>{row.symbol}</strong>
                    <p>{row.setupType || "setup невідомий"}</p>
                  </div>
                  <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side === "long" ? "LONG" : "SHORT"}</Badge>
                </div>
                <div className="mobileCardValue">{formatSignedCurrency(row.netPnl)}</div>
                <div className="mobileCardMeta">
                  <span>Entry {formatPrice(row.entryPrice)}</span>
                  <span>Current {formatPrice(row.currentPrice)}</span>
                  <span>RR {formatNumber(row.rr, 2)}</span>
                </div>
              </>
            )}
          />
        </Panel>

        <Panel title="Кандидати" subtitle="Які сигнали ще дозрівають і чого їм бракує.">
          <DataTable
            rowKey={(row) => row.id}
            rows={recentCandidates}
            onRowClick={(row) => onSelectSignal(row.id)}
            emptyTitle="Активних кандидатів немає"
            emptyDescription={`Останнє сканування було ${formatRelativeTime(runtime.updatedAt)}. Нові сетапи з'являться тут.`}
            columns={[
              {
                key: "symbol",
                label: "Кандидат",
                sticky: true,
                render: (row) => (
                  <div className="symbolCell">
                    <strong>{row.symbol}</strong>
                    <Badge tone={row.direction === "long" ? "positive" : "negative"}>{row.direction === "long" ? "LONG" : "SHORT"}</Badge>
                  </div>
                )
              },
              { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.score, 2), sortValue: (row) => row.score },
              { key: "rr", label: "Expected RR", align: "right", render: (row) => formatNumber(row.expectedRr, 2), sortValue: (row) => row.expectedRr },
              { key: "status", label: "Статус", render: (row) => row.blockedReason || "Підтверджується" }
            ]}
            renderCard={(row) => (
              <>
                <div className="mobileCardHeader">
                  <div>
                    <strong>{row.symbol}</strong>
                    <p>{row.setupType || "candidate"}</p>
                  </div>
                  <Badge tone={row.direction === "long" ? "positive" : "negative"}>{row.direction === "long" ? "LONG" : "SHORT"}</Badge>
                </div>
                <div className="mobileCardMeta">
                  <span>Score {formatNumber(row.score, 2)}</span>
                  <span>RR {formatNumber(row.expectedRr, 2)}</span>
                </div>
                <p className="inlineNarrative">{row.blockedReason || "Очікує додаткового підтвердження flow і persistence."}</p>
              </>
            )}
          />
        </Panel>

        <Panel title="Останні угоди" subtitle="Найсвіжіші закриття з фокусом на net PnL.">
          <DataTable
            rowKey={(row) => row.id}
            rows={recentTrades}
            onRowClick={(row) => onSelectTrade(row.id)}
            emptyTitle="Після обнулення статистики завершених угод ще немає"
            emptyDescription="Перші закриті paper-угоди з'являться тут автоматично."
            columns={[
              {
                key: "symbol",
                label: "Угода",
                sticky: true,
                render: (row) => (
                  <div className="symbolCell">
                    <strong>{row.symbol}</strong>
                    <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side === "long" ? "LONG" : "SHORT"}</Badge>
                  </div>
                )
              },
              { key: "time", label: "Exit time", render: (row) => formatDateTime(row.closedTimestamp, true), sortValue: (row) => row.closedTimestamp },
              { key: "reason", label: "Exit", render: (row) => row.exitReason || "—" },
              { key: "net", label: "Net PnL", align: "right", render: (row) => <span className="metricPrimary">{formatSignedCurrency(row.netPnl)}</span>, sortValue: (row) => row.netPnl }
            ]}
            renderCard={(row) => (
              <>
                <div className="mobileCardHeader">
                  <div>
                    <strong>{row.symbol}</strong>
                    <p>{formatDateTime(row.closedTimestamp, true)}</p>
                  </div>
                  <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side === "long" ? "LONG" : "SHORT"}</Badge>
                </div>
                <div className="mobileCardValue">{formatSignedCurrency(row.netPnl)}</div>
                <div className="mobileCardMeta">
                  <span>{row.exitReason || "—"}</span>
                  <span>RR {formatNumber(row.rr, 2)}</span>
                  <span>Score {formatNumber(row.score, 2)}</span>
                </div>
              </>
            )}
          />
        </Panel>
      </section>
    </div>
  );
}
