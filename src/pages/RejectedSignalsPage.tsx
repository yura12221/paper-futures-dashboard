import { Panel } from "../components/common/Panel";
import { DataTable } from "../components/common/DataTable";
import { DistributionBars } from "../components/charts/StatCharts";
import { Badge } from "../components/common/Badge";
import { formatCompactCurrency, formatDateTime, formatNumber, humanizeKey } from "../lib/formatters";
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

      <Panel title="Відхилені сигнали" subtitle="Чому candidate не дійшов до позиції.">
        <DataTable
          rowKey={(row) => row.id}
          rows={rows}
          enableColumnSelector
          initialSort={{ key: "time", direction: "desc" }}
          emptyTitle="Немає відхилених сигналів"
          emptyDescription="Коли candidate відпаде на будь-якому з фільтрів, тут з'явиться причина."
          columns={[
            {
              key: "symbol",
              label: "Сигнал",
              sticky: true,
              render: (row) => (
                <div className="symbolCell">
                  <strong>{row.symbol}</strong>
                  <div className="symbolMeta">
                    <Badge tone={row.direction === "long" ? "positive" : "negative"}>{row.direction === "long" ? "LONG" : "SHORT"}</Badge>
                    <span>{row.setupType || "setup"}</span>
                  </div>
                </div>
              ),
              sortValue: (row) => row.symbol
            },
            { key: "time", label: "Time", render: (row) => formatDateTime(row.timestamp, true), sortValue: (row) => row.timestamp },
            { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.score, 2), sortValue: (row) => row.score },
            { key: "reason", label: "Rejection reason", render: (row) => humanizeKey(row.rejectionReason), sortValue: (row) => row.rejectionReason },
            { key: "rr", label: "Expected RR", align: "right", render: (row) => formatNumber(row.rr, 2), sortValue: (row) => row.rr },
            { key: "spread", label: "Spread", align: "right", render: (row) => formatNumber(row.spreadPct, 4), sortValue: (row) => row.spreadPct, defaultVisible: false },
            { key: "depth", label: "Depth", align: "right", render: (row) => formatCompactCurrency(row.depthUsd), sortValue: (row) => row.depthUsd, defaultVisible: false },
            { key: "feeRatio", label: "Fee ratio", align: "right", render: (row) => formatNumber(row.feeRatio, 2), sortValue: (row) => row.feeRatio, defaultVisible: false },
            { key: "cooldown", label: "Cooldown", render: (row) => row.cooldown ? "Так" : "Ні", sortValue: (row) => Number(row.cooldown) },
            { key: "regime", label: "H1 regime", render: (row) => row.h1Regime || "—", sortValue: (row) => row.h1Regime }
          ]}
          renderCard={(row) => (
            <>
              <div className="mobileCardHeader">
                <div>
                  <strong>{row.symbol}</strong>
                  <p>{formatDateTime(row.timestamp, true)}</p>
                </div>
                <Badge tone={row.direction === "long" ? "positive" : "negative"}>{row.direction === "long" ? "LONG" : "SHORT"}</Badge>
              </div>
              <div className="mobileCardMeta">
                <span>{humanizeKey(row.rejectionReason)}</span>
                <span>Score {formatNumber(row.score, 2)}</span>
                <span>RR {formatNumber(row.rr, 2)}</span>
                <span>{row.h1Regime || "—"}</span>
              </div>
            </>
          )}
        />
      </Panel>
    </div>
  );
}
