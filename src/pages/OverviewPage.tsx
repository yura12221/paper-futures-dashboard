import { KpiCard } from "../components/common/KpiCard";
import { Panel } from "../components/common/Panel";
import { TrendChart, DistributionBars } from "../components/charts/StatCharts";
import { DataTable } from "../components/common/DataTable";
import { Badge } from "../components/common/Badge";
import { formatCurrency, formatNumber, formatPercent, formatPrice, formatSignedCurrency, formatDateTime } from "../lib/formatters";
import type { RuntimePayload } from "../types/telemetry";

export function OverviewPage({
  runtime
}: {
  runtime: RuntimePayload;
}) {
  const overview = runtime.overview;
  return (
    <div className="pageGrid">
      <section className="kpiGrid">
        <KpiCard label="Paper balance" value={formatCurrency(overview.paperBalance)} delta={formatSignedCurrency(overview.pnlToday)} tooltip="Поточний баланс paper-акаунта після всіх завершених угод." tone="info" />
        <KpiCard label="Equity" value={formatCurrency(overview.equity)} delta={formatSignedCurrency(overview.unrealizedPnl)} tooltip="Баланс з урахуванням відкритих позицій." tone="info" />
        <KpiCard label="Net PnL" value={formatSignedCurrency(overview.netPnl)} delta={formatSignedCurrency(overview.realizedPnl)} tooltip="Сумарний реалізований і нереалізований PnL." tone={overview.netPnl >= 0 ? "positive" : "negative"} />
        <KpiCard label="PnL сьогодні" value={formatSignedCurrency(overview.pnlToday)} tooltip="Net PnL за поточну локальну добу." tone={overview.pnlToday >= 0 ? "positive" : "negative"} />
        <KpiCard label="Unrealized PnL" value={formatSignedCurrency(overview.unrealizedPnl)} tooltip="Плаваючий результат по відкритих позиціях." tone={overview.unrealizedPnl >= 0 ? "positive" : "negative"} />
        <KpiCard label="Total fees" value={formatCurrency(overview.totalFees)} tooltip="Усі комісії, сплачені в поточному циклі." tone="warning" />
        <KpiCard label="Win rate" value={formatPercent(overview.winRate)} tooltip="Частка прибуткових paper-угод." tone="positive" />
        <KpiCard label="Profit factor" value={formatNumber(overview.profitFactor, 2)} tooltip="Відношення gross profit до gross loss." tone="positive" />
        <KpiCard label="Expectancy" value={formatSignedCurrency(overview.expectancy)} tooltip="Середнє очікування на одну завершену угоду." tone={overview.expectancy >= 0 ? "positive" : "negative"} />
        <KpiCard label="Max drawdown" value={formatPercent(overview.maxDrawdown)} tooltip="Максимальна просадка equity у поточному циклі." tone="warning" />
        <KpiCard label="Відкриті позиції" value={String(overview.openPositionsCount)} tooltip="Кількість активних paper-позицій зараз." tone="info" />
        <KpiCard label="Активні candidates" value={String(overview.candidatesCount)} tooltip="Кандидати, що проходять етап підтвердження." tone="warning" />
      </section>

      <section className="gridTwo">
        <Panel title="Equity curve">
          <TrendChart data={runtime.equity.equityCurve} color="#2f6fed" currency />
        </Panel>
        <Panel title="Cumulative net PnL">
          <TrendChart data={runtime.equity.cumulativeNetPnl} color="#2cb67d" currency />
        </Panel>
        <Panel title="PnL за днями">
          <DistributionBars data={runtime.equity.dailyPnl} currency />
        </Panel>
        <Panel title="Fees over time">
          <TrendChart data={runtime.equity.feesOverTime} color="#f59f00" currency />
        </Panel>
        <Panel title="PnL за причиною виходу">
          <DistributionBars data={runtime.equity.pnlByExitReason} currency />
        </Panel>
        <Panel title="Trades by setup type">
          <DistributionBars data={runtime.equity.tradesBySetupType} />
        </Panel>
      </section>

      <section className="gridTwo">
        <Panel title="Останні відкриті позиції">
          <DataTable
            rowKey={(row) => row.id}
            rows={runtime.positions.slice(0, 6)}
            emptyTitle="Немає позицій"
            emptyDescription="Після наступного входу тут з’являться останні відкриті позиції."
            columns={[
              { key: "symbol", label: "Symbol", render: (row) => row.symbol },
              { key: "side", label: "Side", render: (row) => <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side.toUpperCase()}</Badge> },
              { key: "entry", label: "Entry", align: "right", render: (row) => formatPrice(row.entryPrice) },
              { key: "net", label: "Net PnL", align: "right", render: (row) => formatSignedCurrency(row.netPnl) }
            ]}
          />
        </Panel>
        <Panel title="Останні candidates">
          <DataTable
            rowKey={(row) => row.id}
            rows={runtime.candidates.active.slice(0, 6)}
            emptyTitle="Немає candidates"
            emptyDescription="Коли бот сформує candidate, тут буде видно перші сигнали."
            columns={[
              { key: "symbol", label: "Symbol", render: (row) => row.symbol },
              { key: "direction", label: "Direction", render: (row) => <Badge tone={row.direction === "long" ? "positive" : "negative"}>{row.direction.toUpperCase()}</Badge> },
              { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.score, 2) },
              { key: "status", label: "Статус", render: (row) => row.blockedReason || "Підтверджується" }
            ]}
          />
        </Panel>
        <Panel title="Останні завершені угоди">
          <DataTable
            rowKey={(row) => row.id}
            rows={runtime.trades.items.slice(-6).reverse()}
            emptyTitle="Немає угод"
            emptyDescription="Історія завершених угод з’явиться після перших закриттів."
            columns={[
              { key: "time", label: "Time", render: (row) => formatDateTime(row.closedTimestamp, true) },
              { key: "symbol", label: "Symbol", render: (row) => row.symbol },
              { key: "exitReason", label: "Exit", render: (row) => row.exitReason || "—" },
              { key: "net", label: "Net PnL", align: "right", render: (row) => formatSignedCurrency(row.netPnl) }
            ]}
          />
        </Panel>
        <Panel title="Стислий системний стан">
          <div className="systemSummaryGrid">
            <div><span>Bot</span><strong>{runtime.system.botOnline ? "ONLINE" : "OFFLINE"}</strong></div>
            <div><span>Bybit WS</span><strong>{runtime.system.bybitWebSocket.status}</strong></div>
            <div><span>Binance WS</span><strong>{runtime.system.binanceWebSocket.status}</strong></div>
            <div><span>Version</span><strong>{runtime.system.applicationVersion || "—"}</strong></div>
          </div>
        </Panel>
      </section>
    </div>
  );
}
