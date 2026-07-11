import { useMemo, useState } from "react";
import { DataTable } from "../components/common/DataTable";
import { Badge } from "../components/common/Badge";
import { formatDateTime, formatDuration, formatNumber, formatPrice, formatSignedCurrency, humanizeKey } from "../lib/formatters";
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
        <select value={side} onChange={(event) => setSide(event.target.value)} aria-label="Фільтр side">
          <option value="all">Усі side</option>
          <option value="long">Long</option>
          <option value="short">Short</option>
        </select>
        <select value={result} onChange={(event) => setResult(event.target.value)} aria-label="Фільтр результату">
          <option value="all">Усі результати</option>
          <option value="profit">Тільки profit</option>
          <option value="loss">Тільки loss</option>
        </select>
      </div>

      <DataTable
        rowKey={(row) => row.id}
        rows={filtered}
        onRowClick={(row) => onSelectTrade(row.id)}
        enableColumnSelector
        initialSort={{ key: "time", direction: "desc" }}
        emptyTitle="Після обнулення статистики завершених угод ще немає"
        emptyDescription="Щойно перші угоди закриються, тут з'явиться повна історія з входом, виходом і деталями."
        columns={[
          {
            key: "symbol",
            label: "Угода",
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
          { key: "time", label: "Time", render: (row) => formatDateTime(row.closedTimestamp, true), sortValue: (row) => row.closedTimestamp },
          { key: "entry", label: "Entry", align: "right", render: (row) => formatPrice(row.entryPrice), sortValue: (row) => row.entryPrice },
          { key: "exit", label: "Exit", align: "right", render: (row) => formatPrice(row.exitPrice), sortValue: (row) => row.exitPrice },
          { key: "reason", label: "Exit reason", render: (row) => humanizeKey(row.exitReason), sortValue: (row) => row.exitReason },
          { key: "rr", label: "RR", align: "right", render: (row) => formatNumber(row.rr, 2), sortValue: (row) => row.rr },
          { key: "gross", label: "Gross PnL", align: "right", render: (row) => formatSignedCurrency(row.grossPnl), sortValue: (row) => row.grossPnl, defaultVisible: false },
          { key: "fees", label: "Fees", align: "right", render: (row) => formatSignedCurrency(row.fees), sortValue: (row) => row.fees, defaultVisible: false },
          { key: "net", label: "Net PnL", align: "right", render: (row) => <span className="metricPrimary">{formatSignedCurrency(row.netPnl)}</span>, sortValue: (row) => row.netPnl },
          { key: "mfe", label: "MFE", align: "right", render: (row) => formatNumber(row.mfeR, 2), sortValue: (row) => row.mfeR },
          { key: "mae", label: "MAE", align: "right", render: (row) => formatNumber(row.maeR, 2), sortValue: (row) => row.maeR },
          { key: "duration", label: "Duration", align: "right", render: (row) => formatDuration(row.timeToExitMs), sortValue: (row) => row.timeToExitMs },
          { key: "score", label: "Score", align: "right", render: (row) => formatNumber(row.score, 2), sortValue: (row) => row.score }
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
              <span>{humanizeKey(row.exitReason)}</span>
              <span>Entry {formatPrice(row.entryPrice)}</span>
              <span>Exit {formatPrice(row.exitPrice)}</span>
              <span>RR {formatNumber(row.rr, 2)}</span>
              <span>Duration {formatDuration(row.timeToExitMs)}</span>
            </div>
          </>
        )}
      />
    </div>
  );
}
