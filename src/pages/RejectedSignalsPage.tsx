import { Panel } from "../components/common/Panel";
import { DataTable } from "../components/common/DataTable";
import { DistributionBars } from "../components/charts/StatCharts";
import { formatCompactCurrency, formatDateTime, formatNumber } from "../lib/formatters";
import type { RejectedSignalItem } from "../types/telemetry";

export function RejectedSignalsPage({ rows }: { rows: RejectedSignalItem[] }) {
  const byReason = Object.entries(rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.rejectionReason] = (acc[row.rejectionReason] || 0) + 1;
    return acc;
  }, {})).map(([name, value]) => ({ name, value }));

  const bySymbol = Object.entries(rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.symbol] = (acc[row.symbol] || 0) + 1;
    return acc;
  }, {})).map(([name, value]) => ({ name, value })).slice(0, 12);

  return (
    <div className="pageGrid">
      <section className="gridTwo">
        <Panel title="Відмови за причинами">
          <DistributionBars data={byReason} />
        </Panel>
        <Panel title="Відмови за symbol">
          <DistributionBars data={bySymbol} />
        </Panel>
      </section>
      <Panel title="Відхилені сигнали">
        <DataTable
          rowKey={(row) => row.id}
          rows={rows}
          emptyTitle="Немає відхилень"
          emptyDescription="Тут зберігаються причини, через які candidate не став позицією."
          columns={[
            { key: "time", label: "Time", render: (row) => formatDateTime(row.timestamp, true) },
            { key: "symbol", label: "Symbol", render: (row) => row.symbol },
            { key: "direction", label: "Direction", render: (row) => row.direction.toUpperCase() },
            { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.score, 2) },
            { key: "setup", label: "Setup", render: (row) => row.setupType || "—" },
            { key: "reason", label: "Rejection reason", render: (row) => row.rejectionReason },
            { key: "rr", label: "Expected RR", align: "right", render: (row) => formatNumber(row.rr, 2) },
            { key: "spread", label: "Spread", align: "right", render: (row) => formatNumber(row.spreadPct, 4) },
            { key: "depth", label: "Depth", align: "right", render: (row) => formatCompactCurrency(row.depthUsd) },
            { key: "feeRatio", label: "Fee ratio", align: "right", render: (row) => formatNumber(row.feeRatio, 2) },
            { key: "cooldown", label: "Cooldown", render: (row) => row.cooldown ? "Так" : "Ні" },
            { key: "regime", label: "H1 regime", render: (row) => row.h1Regime || "—" }
          ]}
        />
      </Panel>
    </div>
  );
}
