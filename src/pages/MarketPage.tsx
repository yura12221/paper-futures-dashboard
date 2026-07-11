import { useMemo, useState } from "react";
import { Panel } from "../components/common/Panel";
import { MarketChart } from "../components/market/MarketChart";
import { SignalReasonPanel } from "../components/market/SignalReasonPanel";
import { Badge } from "../components/common/Badge";
import { formatCompactCurrency, formatNumber, formatPercent, formatPrice } from "../lib/formatters";
import type {
  MarketCandlesResponse,
  MarketDetailResponse,
  MarketLayer,
  MarketListItem,
  MarketMarkersResponse,
  SignalDetailResponse,
  TradeDetailResponse
} from "../types/telemetry";

const filters = [
  { id: "all", label: "Усі" },
  { id: "position", label: "Є позиція" },
  { id: "candidate", label: "Candidate" },
  { id: "long", label: "Long signal" },
  { id: "short", label: "Short signal" },
  { id: "shadow", label: "Shadow" }
] as const;

const layers: MarketLayer[] = ["entries", "exits", "supportResistance", "liquidity", "walls", "candidates", "rejected", "volume"];

export function MarketPage({
  markets,
  selectedSymbol,
  onSelectSymbol,
  marketDetail,
  marketCandles,
  marketMarkers,
  selectedSignal,
  selectedTrade,
  onSelectSignal,
  onSelectTrade
}: {
  markets: MarketListItem[];
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  marketDetail: MarketDetailResponse | null;
  marketCandles: MarketCandlesResponse | null;
  marketMarkers: MarketMarkersResponse | null;
  selectedSignal: SignalDetailResponse | null;
  selectedTrade: TradeDetailResponse | null;
  onSelectSignal: (signalId: string) => void;
  onSelectTrade: (tradeId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [visibleLayers, setVisibleLayers] = useState<Record<MarketLayer, boolean>>({
    entries: true,
    exits: true,
    supportResistance: true,
    liquidity: true,
    walls: true,
    candidates: true,
    rejected: true,
    volume: true
  });

  const visibleMarkets = useMemo(
    () => markets.filter((item) => {
      if (query && !item.symbol.toLowerCase().includes(query.toLowerCase())) return false;
      if (filter === "position" && !item.hasPosition) return false;
      if (filter === "candidate" && !item.hasCandidate) return false;
      if (filter === "long" && item.side !== "long") return false;
      if (filter === "short" && item.side !== "short") return false;
      if (filter === "shadow" && !item.isShadow) return false;
      return true;
    }),
    [filter, markets, query]
  );

  return (
    <div className="marketLayout">
      <aside className="marketListPanel">
        <div className="marketFilters">
          <input
            type="search"
            placeholder="Пошук символу"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Пошук символу"
          />
          <div className="segmented">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                className={filter === item.id ? "active" : ""}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="marketRows">
          {visibleMarkets.map((item) => (
            <button
              key={item.symbol}
              type="button"
              className={`marketRow ${item.symbol === selectedSymbol ? "active" : ""}`}
              onClick={() => onSelectSymbol(item.symbol)}
            >
              <div>
                <strong>{item.symbol}</strong>
                <span>{item.status}</span>
              </div>
              <div>
                <strong>{formatPrice(item.price)}</strong>
                <span>{formatCompactCurrency(item.turnoverUsd)}</span>
              </div>
              <div>
                <Badge tone={item.side === "long" ? "positive" : item.side === "short" ? "negative" : "neutral"}>
                  {item.side ? item.side.toUpperCase() : "WATCH"}
                </Badge>
                <span>{formatNumber(item.score, 2)}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="marketMain">
        <Panel
          title={`${selectedSymbol} · 5m Market`}
          subtitle="Candlestick chart з шаром entry/exit/candidate/wall/liquidity та volume histogram."
          actions={
            <div className="layerToggles">
              {layers.map((layer) => (
                <button
                  key={layer}
                  type="button"
                  className={visibleLayers[layer] ? "active" : ""}
                  onClick={() => setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] }))}
                >
                  {layer}
                </button>
              ))}
            </div>
          }
        >
          <MarketChart
            candles={marketCandles}
            markers={marketMarkers}
            visibleLayers={visibleLayers}
            signalDetail={selectedSignal}
            tradeDetail={selectedTrade}
            onSelectSignal={onSelectSignal}
            onSelectTrade={onSelectTrade}
          />
        </Panel>

        <div className="marketSummaryBar">
          <Info label="24h turnover" value={formatCompactCurrency(marketDetail?.turnoverUsd)} />
          <Info label="Spread" value={formatPercent(marketDetail?.spreadPct)} />
          <Info label="Depth" value={formatCompactCurrency(marketDetail?.depthUsd)} />
          <Info label="Flow score" value={formatNumber(marketDetail?.flow?.flowScore, 2)} />
          <Info label="Trade delta" value={formatNumber(marketDetail?.flow?.tradeDelta, 2)} />
          <Info label="Imbalance" value={formatNumber(marketDetail?.flow?.imbalance, 2)} />
          <Info label="H1 regime" value={typeof marketDetail?.regime === "string" ? marketDetail.regime : String(marketDetail?.regime?.regime || "—")} />
        </div>
      </section>

      <section className="marketSide">
        <SignalReasonPanel signal={selectedSignal} trade={selectedTrade} />
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="infoChip">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
