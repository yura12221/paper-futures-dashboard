import { KpiCard } from "../components/common/KpiCard";
import { Panel } from "../components/common/Panel";
import { DataTable } from "../components/common/DataTable";
import { DistributionBars, TrendChart } from "../components/charts/StatCharts";
import { Badge } from "../components/common/Badge";
import { formatDateTime, formatNumber, formatPrice, formatSignedCurrency, joinReasons } from "../lib/formatters";
import type { EarlyAbortsResponse } from "../types/telemetry";

export function EarlyAbortPage({ payload }: { payload: EarlyAbortsResponse }) {
  const summary = payload.summary;
  return (
    <div className="pageGrid">
      <section className="kpiGrid">
        <KpiCard label="Total aborts" value={String(summary.total)} tooltip="Скільки разів early abort спрацював у поточному циклі." tone="warning" />
        <KpiCard label="Good aborts" value={String(summary.savedMoneyCount)} tooltip="Abort, які реально зберегли гроші проти hypothetical сценарію." tone="positive" />
        <KpiCard label="Bad aborts" value={String(summary.cutTpCount)} tooltip="Abort, які відрізали майбутній TP." tone="negative" />
        <KpiCard label="Neutral aborts" value={String(summary.neutralCount)} tooltip="Abort з близьким до нуля впливом." tone="neutral" />
        <KpiCard label="Actual abort PnL" value={formatSignedCurrency(summary.actualPnl)} tooltip="Фактичний результат ранніх виходів." tone={summary.actualPnl >= 0 ? "positive" : "negative"} />
        <KpiCard label="Hypothetical PnL" value={formatSignedCurrency(summary.hypotheticalPnlWithoutAbort)} tooltip="Що було б без abort до початкового SL або TP." tone={summary.hypotheticalPnlWithoutAbort >= 0 ? "positive" : "negative"} />
        <KpiCard label="Total abort value" value={formatSignedCurrency(summary.totalAbortValue)} tooltip="Actual minus hypothetical: чи допомагає early abort в цілому." tone={summary.totalAbortValue >= 0 ? "positive" : "negative"} />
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
        <Panel title="Reasons distribution">
          <DistributionBars data={Object.entries(summary.reasonsDistribution).map(([name, value]) => ({ name, value }))} />
        </Panel>
        <Panel title="Abort value by symbol">
          <DistributionBars data={summary.bySymbol} currency />
        </Panel>
      </section>

      <Panel title="Abort tape" subtitle="Фактична користь або шкода кожного раннього виходу.">
        <DataTable
          rowKey={(row) => row.id}
          rows={payload.items}
          enableColumnSelector
          initialSort={{ key: "time", direction: "desc" }}
          emptyTitle="У новому тестовому циклі early abort ще не спрацьовував"
          emptyDescription="Щойно станеться перший abort, тут буде видно, чи він реально допоміг або зіпсував результат."
          columns={[
            {
              key: "symbol",
              label: "Abort",
              sticky: true,
              render: (row) => (
                <div className="symbolCell">
                  <strong>{row.symbol}</strong>
                  <div className="symbolMeta">
                    <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side === "long" ? "LONG" : "SHORT"}</Badge>
                    <span>{abortToneLabel(row.abortValue)}</span>
                  </div>
                </div>
              ),
              sortValue: (row) => row.symbol
            },
            { key: "time", label: "Time", render: (row) => formatDateTime(row.timestamp, true), sortValue: (row) => row.timestamp },
            { key: "entry", label: "Entry", align: "right", render: (row) => formatPrice(row.entryPrice), sortValue: (row) => row.entryPrice },
            { key: "abort", label: "Abort price", align: "right", render: (row) => formatPrice(row.abortPrice), sortValue: (row) => row.abortPrice },
            { key: "actual", label: "Actual PnL", align: "right", render: (row) => formatSignedCurrency(row.actualAbortPnl), sortValue: (row) => row.actualAbortPnl },
            { key: "hypothetical", label: "Hypothetical", align: "right", render: (row) => formatSignedCurrency(row.hypotheticalPnlWithoutAbort), sortValue: (row) => row.hypotheticalPnlWithoutAbort, defaultVisible: false },
            { key: "value", label: "Abort value", align: "right", render: (row) => <span className="metricPrimary">{formatSignedCurrency(row.abortValue)}</span>, sortValue: (row) => row.abortValue },
            { key: "reasons", label: "Reasons", render: (row) => joinReasons(row.reasons) },
            { key: "mfe", label: "MFE", align: "right", render: (row) => formatNumber(row.mfeBeforeAbort, 2), sortValue: (row) => row.mfeBeforeAbort, defaultVisible: false },
            { key: "mae", label: "MAE", align: "right", render: (row) => formatNumber(row.maeBeforeAbort, 2), sortValue: (row) => row.maeBeforeAbort, defaultVisible: false },
            { key: "outcome", label: "Outcome", render: (row) => row.outcomeAfterAbort }
          ]}
          renderCard={(row) => (
            <>
              <div className="mobileCardHeader">
                <div>
                  <strong>{row.symbol}</strong>
                  <p>{formatDateTime(row.timestamp, true)}</p>
                </div>
                <Badge tone={row.abortValue > 0 ? "positive" : row.abortValue < 0 ? "negative" : "neutral"}>
                  {abortToneLabel(row.abortValue)}
                </Badge>
              </div>
              <div className="mobileCardValue">{formatSignedCurrency(row.abortValue)}</div>
              <div className="mobileCardMeta">
                <span>Actual {formatSignedCurrency(row.actualAbortPnl)}</span>
                <span>Hypothetical {formatSignedCurrency(row.hypotheticalPnlWithoutAbort)}</span>
                <span>{row.outcomeAfterAbort}</span>
              </div>
              <p className="inlineNarrative">{joinReasons(row.reasons)}</p>
            </>
          )}
        />
      </Panel>
    </div>
  );
}

function abortToneLabel(value: number): string {
  if (value > 0) return "врятував";
  if (value < 0) return "зіпсував";
  return "нейтрально";
}
