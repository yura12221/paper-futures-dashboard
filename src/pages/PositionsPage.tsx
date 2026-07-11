import { DataTable } from "../components/common/DataTable";
import { Badge } from "../components/common/Badge";
import { formatCurrency, formatDuration, formatNumber, formatPrice, formatSignedCurrency } from "../lib/formatters";
import type { PositionItem } from "../types/telemetry";

export function PositionsPage({
  rows,
  onSelectSignal
}: {
  rows: PositionItem[];
  onSelectSignal: (signalId: string) => void;
}) {
  return (
    <DataTable
      rowKey={(row) => row.id}
      rows={rows}
      onRowClick={(row) => onSelectSignal(row.signalId)}
      emptyTitle="Позицій немає"
      emptyDescription="Коли бот відкриє paper-position, вона з’явиться тут із повною математикою та ризиком."
      columns={[
        { key: "symbol", label: "Symbol", render: (row) => row.symbol },
        { key: "side", label: "Side", render: (row) => <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side.toUpperCase()}</Badge> },
        { key: "setup", label: "Setup", render: (row) => row.setupType || "—" },
        { key: "entry", label: "Entry", align: "right", render: (row) => formatPrice(row.entryPrice) },
        { key: "current", label: "Current", align: "right", render: (row) => formatPrice(row.currentPrice) },
        { key: "stop", label: "Stop", align: "right", render: (row) => formatPrice(row.stopPrice) },
        { key: "take", label: "Take", align: "right", render: (row) => formatPrice(row.takePrice) },
        { key: "rr", label: "RR", align: "right", render: (row) => formatNumber(row.rr, 2) },
        { key: "risk", label: "Risk", align: "right", render: (row) => formatCurrency(row.riskUsd) },
        { key: "notional", label: "Notional", align: "right", render: (row) => formatCurrency(row.positionNotional) },
        { key: "gross", label: "Gross PnL", align: "right", render: (row) => formatSignedCurrency(row.grossPnl) },
        { key: "fees", label: "Fees", align: "right", render: (row) => formatCurrency(row.estimatedFees) },
        { key: "net", label: "Net PnL", align: "right", render: (row) => formatSignedCurrency(row.netPnl) },
        { key: "mfe", label: "MFE", align: "right", render: (row) => formatNumber(row.mfe, 2) },
        { key: "mae", label: "MAE", align: "right", render: (row) => formatNumber(row.mae, 2) },
        { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.signalScore, 2) },
        { key: "age", label: "Age", align: "right", render: (row) => formatDuration(row.positionAgeMs) }
      ]}
    />
  );
}
