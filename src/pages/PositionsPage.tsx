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
      enableColumnSelector
      initialSort={{ key: "net", direction: "desc" }}
      emptyTitle="Зараз відкритих позицій немає"
      emptyDescription="Бот аналізує інструменти й чекає на валідний вхід. Коли позиція відкриється, тут одразу буде її математика та PnL."
      columns={[
        {
          key: "symbol",
          label: "Позиція",
          sticky: true,
          render: (row) => (
            <div className="symbolCell">
              <strong>{row.symbol}</strong>
              <div className="symbolMeta">
                <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side === "long" ? "LONG" : "SHORT"}</Badge>
                <span>{row.setupType || "setup"}</span>
              </div>
            </div>
          ),
          sortValue: (row) => row.symbol
        },
        { key: "entry", label: "Entry", align: "right", render: (row) => formatPrice(row.entryPrice), sortValue: (row) => row.entryPrice },
        { key: "current", label: "Current", align: "right", render: (row) => formatPrice(row.currentPrice), sortValue: (row) => row.currentPrice },
        { key: "stop", label: "Stop", align: "right", render: (row) => formatPrice(row.stopPrice), sortValue: (row) => row.stopPrice },
        { key: "take", label: "Take", align: "right", render: (row) => formatPrice(row.takePrice), sortValue: (row) => row.takePrice },
        { key: "rr", label: "RR", align: "right", render: (row) => formatNumber(row.rr, 2), sortValue: (row) => row.rr },
        { key: "risk", label: "Risk", align: "right", render: (row) => formatCurrency(row.riskUsd), sortValue: (row) => row.riskUsd },
        { key: "notional", label: "Notional", align: "right", render: (row) => formatCurrency(row.positionNotional), sortValue: (row) => row.positionNotional, defaultVisible: false },
        { key: "gross", label: "Gross PnL", align: "right", render: (row) => formatSignedCurrency(row.grossPnl), sortValue: (row) => row.grossPnl, defaultVisible: false },
        { key: "fees", label: "Fees", align: "right", render: (row) => formatCurrency(row.estimatedFees), sortValue: (row) => row.estimatedFees, defaultVisible: false },
        { key: "net", label: "Net PnL", align: "right", render: (row) => <span className="metricPrimary">{formatSignedCurrency(row.netPnl)}</span>, sortValue: (row) => row.netPnl },
        { key: "mfe", label: "MFE", align: "right", render: (row) => formatNumber(row.mfe, 2), sortValue: (row) => row.mfe },
        { key: "mae", label: "MAE", align: "right", render: (row) => formatNumber(row.mae, 2), sortValue: (row) => row.mae },
        { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.signalScore, 2), sortValue: (row) => row.signalScore },
        { key: "age", label: "Age", align: "right", render: (row) => formatDuration(row.positionAgeMs), sortValue: (row) => row.positionAgeMs }
      ]}
      renderCard={(row) => (
        <>
          <div className="mobileCardHeader">
            <div>
              <strong>{row.symbol}</strong>
              <p>{row.setupType || "setup"}</p>
            </div>
            <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side === "long" ? "LONG" : "SHORT"}</Badge>
          </div>
          <div className="mobileCardValue">{formatSignedCurrency(row.netPnl)}</div>
          <div className="mobileCardMeta">
            <span>Entry {formatPrice(row.entryPrice)}</span>
            <span>Current {formatPrice(row.currentPrice)}</span>
            <span>Stop {formatPrice(row.stopPrice)}</span>
            <span>Take {formatPrice(row.takePrice)}</span>
            <span>RR {formatNumber(row.rr, 2)}</span>
            <span>Age {formatDuration(row.positionAgeMs)}</span>
          </div>
        </>
      )}
    />
  );
}
