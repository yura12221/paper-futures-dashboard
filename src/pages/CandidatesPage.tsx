import { DataTable } from "../components/common/DataTable";
import { Badge } from "../components/common/Badge";
import { formatCurrency, formatDuration, formatNumber, formatPrice, joinReasons } from "../lib/formatters";
import type { CandidateItem } from "../types/telemetry";

export function CandidatesPage({ rows }: { rows: CandidateItem[] }) {
  return (
    <DataTable
      rowKey={(row) => row.id}
      rows={rows}
      emptyTitle="Немає candidates"
      emptyDescription="Кандидати з’являться тут, коли бот знайде валідну структуру та почне confirmation."
      columns={[
        { key: "symbol", label: "Symbol", render: (row) => row.symbol },
        { key: "direction", label: "Direction", render: (row) => <Badge tone={row.direction === "long" ? "positive" : "negative"}>{row.direction.toUpperCase()}</Badge> },
        { key: "setup", label: "Setup", render: (row) => row.setupType || "—" },
        { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.score, 2) },
        { key: "progress", label: "Confirmation progress", render: (row) => row.stages.map((stage) => <Badge key={stage.name} tone={stage.passed ? "positive" : "neutral"}>{stage.name}</Badge>) },
        { key: "age", label: "Age", align: "right", render: (row) => formatDuration(row.candidateAgeMs || 0) },
        { key: "price", label: "Current", align: "right", render: (row) => formatPrice(row.currentPrice) },
        { key: "level", label: "Level", align: "right", render: (row) => row.level ? `${formatPrice(row.level.price)} (${row.level.type})` : "—" },
        { key: "rr", label: "Expected RR", align: "right", render: (row) => formatNumber(row.expectedRr, 2) },
        { key: "flow", label: "Flow", align: "right", render: (row) => formatNumber(row.flow, 2) },
        { key: "delta", label: "Delta", align: "right", render: (row) => formatNumber(row.delta, 2) },
        { key: "imbalance", label: "Imbalance", align: "right", render: (row) => formatNumber(row.imbalance, 2) },
        { key: "spread", label: "Spread", align: "right", render: (row) => formatNumber(row.spreadPct, 4) },
        { key: "passed", label: "Підтверджено", render: (row) => joinReasons(row.reasonsPassed) },
        { key: "missing", label: "Бракує", render: (row) => row.blockedReason || joinReasons(row.reasonsMissing) },
        { key: "fees", label: "Expected fees", align: "right", render: (row) => formatCurrency(row.expectedFees) }
      ]}
    />
  );
}
