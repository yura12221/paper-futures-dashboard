import { KpiCard } from "../components/common/KpiCard";
import { Panel } from "../components/common/Panel";
import { DataTable } from "../components/common/DataTable";
import { DistributionBars, TrendChart } from "../components/charts/StatCharts";
import { formatDateTime, formatNumber, formatPrice, formatSignedCurrency, joinReasons } from "../lib/formatters";
import type { EarlyAbortsResponse } from "../types/telemetry";

export function EarlyAbortPage({ payload }: { payload: EarlyAbortsResponse }) {
  const summary = payload.summary;
  return (
    <div className="pageGrid">
      <section className="kpiGrid">
        <KpiCard label="Total early aborts" value={String(summary.total)} tooltip="Загальна кількість early abort у поточній історії." tone="warning" />
        <KpiCard label="Good aborts" value={String(summary.savedMoneyCount)} tooltip="Abort, які покращили фінальний результат проти hypothetical." tone="positive" />
        <KpiCard label="Bad aborts" value={String(summary.cutTpCount)} tooltip="Abort, які відрізали майбутній TP." tone="negative" />
        <KpiCard label="Neutral aborts" value={String(summary.neutralCount)} tooltip="Abort з близьким до нуля impact." tone="neutral" />
        <KpiCard label="Actual abort PnL" value={formatSignedCurrency(summary.actualPnl)} tooltip="Фактичний PnL закриттів через early abort." tone={summary.actualPnl >= 0 ? "positive" : "negative"} />
        <KpiCard label="Hypothetical PnL" value={formatSignedCurrency(summary.hypotheticalPnlWithoutAbort)} tooltip="Що було б без abort до SL/TP." tone={summary.hypotheticalPnlWithoutAbort >= 0 ? "positive" : "negative"} />
        <KpiCard label="Total abort value" value={formatSignedCurrency(summary.totalAbortValue)} tooltip="Actual abort PnL мінус hypothetical без abort." tone={summary.totalAbortValue >= 0 ? "positive" : "negative"} />
        <KpiCard label="Average abort value" value={formatSignedCurrency(summary.averageAbortValue)} tooltip="Середня цінність одного early abort." tone={summary.averageAbortValue >= 0 ? "positive" : "negative"} />
      </section>
      <section className="gridTwo">
        <Panel title="Cumulative abort value">
          <TrendChart
            data={payload.items.map((item) => ({ timestamp: item.timestamp || 0, value: item.abortValue }))}
            color="#ff922b"
            currency
          />
        </Panel>
        <Panel title="Actual vs hypothetical">
          <DistributionBars
            data={[
              { name: "Actual", value: summary.actualPnl },
              { name: "Hypothetical", value: summary.hypotheticalPnlWithoutAbort }
            ]}
            currency
          />
        </Panel>
        <Panel title="Abort reasons distribution">
          <DistributionBars data={Object.entries(summary.reasonsDistribution).map(([name, value]) => ({ name, value }))} />
        </Panel>
        <Panel title="Abort value за setup type">
          <DistributionBars data={summary.bySetupType} currency />
        </Panel>
        <Panel title="Abort value за MAE bucket">
          <DistributionBars data={summary.byMaeBucket} currency />
        </Panel>
        <Panel title="Abort value за symbol">
          <DistributionBars data={summary.bySymbol} currency />
        </Panel>
      </section>
      <Panel title="Early abort tape">
        <DataTable
          rowKey={(row) => row.id}
          rows={payload.items}
          emptyTitle="Немає early abort"
          emptyDescription="Коли спрацює хоча б один abort, тут буде видно його фактичну цінність."
          columns={[
            { key: "time", label: "Time", render: (row) => formatDateTime(row.timestamp, true) },
            { key: "symbol", label: "Symbol", render: (row) => row.symbol },
            { key: "side", label: "Side", render: (row) => row.side.toUpperCase() },
            { key: "entry", label: "Entry", align: "right", render: (row) => formatPrice(row.entryPrice) },
            { key: "abort", label: "Abort price", align: "right", render: (row) => formatPrice(row.abortPrice) },
            { key: "actual", label: "Actual PnL", align: "right", render: (row) => formatSignedCurrency(row.actualAbortPnl) },
            { key: "hypothetical", label: "Hypothetical", align: "right", render: (row) => formatSignedCurrency(row.hypotheticalPnlWithoutAbort) },
            { key: "value", label: "Abort value", align: "right", render: (row) => formatSignedCurrency(row.abortValue) },
            { key: "reasons", label: "Reasons", render: (row) => joinReasons(row.reasons) },
            { key: "mfe", label: "MFE", align: "right", render: (row) => formatNumber(row.mfeBeforeAbort, 2) },
            { key: "mae", label: "MAE", align: "right", render: (row) => formatNumber(row.maeBeforeAbort, 2) },
            { key: "outcome", label: "Outcome", render: (row) => row.outcomeAfterAbort }
          ]}
        />
      </Panel>
    </div>
  );
}
