import { useMemo, useState } from "react";
import { DataTable } from "../components/common/DataTable";
import { Badge } from "../components/common/Badge";
import { formatDateTime, formatDuration, formatNumber, formatPrice, formatSignedCurrency } from "../lib/formatters";
import type { TradeListItem } from "../types/telemetry";

export function TradesPage({
  rows,
  onSelectTrade
}: {
  rows: TradeListItem[];
  onSelectTrade: (tradeId: string) => void;
}) {
  const [symbol, setSymbol] = useState("");
  const [side, setSide] = useState("all");
  const [result, setResult] = useState("all");

  const filtered = useMemo(
    () => rows.filter((item) => {
      if (symbol && !item.symbol.toLowerCase().includes(symbol.toLowerCase())) return false;
      if (side !== "all" && item.side !== side) return false;
      if (result === "profit" && item.netPnl <= 0) return false;
      if (result === "loss" && item.netPnl >= 0) return false;
      return true;
    }),
    [result, rows, side, symbol]
  );

  return (
    <div className="stackPage">
      <div className="filterBar">
        <input type="search" placeholder="Фільтр за symbol" value={symbol} onChange={(event) => setSymbol(event.target.value)} />
        <select value={side} onChange={(event) => setSide(event.target.value)}>
          <option value="all">Усі side</option>
          <option value="long">Long</option>
          <option value="short">Short</option>
        </select>
        <select value={result} onChange={(event) => setResult(event.target.value)}>
          <option value="all">Усі результати</option>
          <option value="profit">Тільки profit</option>
          <option value="loss">Тільки loss</option>
        </select>
      </div>
      <DataTable
        rowKey={(row) => row.id}
        rows={filtered}
        onRowClick={(row) => onSelectTrade(row.id)}
        emptyTitle="Немає угод"
        emptyDescription="Завершені угоди з повною історією, графіком і timeline з’являться тут."
        columns={[
          { key: "time", label: "Time", render: (row) => formatDateTime(row.closedTimestamp, true) },
          { key: "symbol", label: "Symbol", render: (row) => row.symbol },
          { key: "side", label: "Side", render: (row) => <Badge tone={row.side === "long" ? "positive" : "negative"}>{row.side.toUpperCase()}</Badge> },
          { key: "mode", label: "Mode", render: (row) => row.mode },
          { key: "setup", label: "Setup", render: (row) => row.setupType || "—" },
          { key: "entry", label: "Entry", align: "right", render: (row) => formatPrice(row.entryPrice) },
          { key: "exit", label: "Exit", align: "right", render: (row) => formatPrice(row.exitPrice) },
          { key: "exitReason", label: "Exit reason", render: (row) => row.exitReason || "—" },
          { key: "rr", label: "RR", align: "right", render: (row) => formatNumber(row.rr, 2) },
          { key: "gross", label: "Gross PnL", align: "right", render: (row) => formatSignedCurrency(row.grossPnl) },
          { key: "fees", label: "Fees", align: "right", render: (row) => formatSignedCurrency(row.fees) },
          { key: "net", label: "Net PnL", align: "right", render: (row) => formatSignedCurrency(row.netPnl) },
          { key: "mfe", label: "MFE", align: "right", render: (row) => formatNumber(row.mfeR, 2) },
          { key: "mae", label: "MAE", align: "right", render: (row) => formatNumber(row.maeR, 2) },
          { key: "duration", label: "Duration", align: "right", render: (row) => formatDuration(row.timeToExitMs) },
          { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.score, 2) }
        ]}
      />
    </div>
  );
}
