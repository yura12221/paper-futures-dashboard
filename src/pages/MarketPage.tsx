import { useMemo, useState } from "react";
import { Panel } from "../components/common/Panel";
import { MarketChart } from "../components/market/MarketChart";
import { SignalReasonPanel } from "../components/market/SignalReasonPanel";
import { Badge } from "../components/common/Badge";
import { Drawer } from "../components/common/Drawer";
import { EmptyState } from "../components/common/EmptyState";
import { useMediaQuery } from "../hooks/use-media-query";
import {
  formatCompactCurrency,
  formatNumber,
  formatPercent,
  formatPrice,
  humanizeKey
} from "../lib/formatters";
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

const groupedLayers: Array<{ id: string; label: string; layers: MarketLayer[] }> = [
  { id: "trades", label: "Trades", layers: ["entries", "exits"] },
  { id: "candidates", label: "Candidates", layers: ["candidates"] },
  { id: "rejected", label: "Rejected", layers: ["rejected"] },
  { id: "levels", label: "Levels", layers: ["supportResistance"] },
  { id: "liquidity", label: "Liquidity", layers: ["liquidity"] },
  { id: "walls", label: "Walls", layers: ["walls"] },
  { id: "volume", label: "Volume", layers: ["volume"] }
];

export function MarketPage({
  markets,
  selectedSymbol,
  selectedMarket,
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
  selectedMarket: MarketListItem | null;
  onSelectSymbol: (symbol: string) => void;
  marketDetail: MarketDetailResponse | null;
  marketCandles: MarketCandlesResponse | null;
  marketMarkers: MarketMarkersResponse | null;
  selectedSignal: SignalDetailResponse | null;
  selectedTrade: TradeDetailResponse | null;
  onSelectSignal: (signalId: string | null) => void;
  onSelectTrade: (tradeId: string | null) => void;
}) {
  const isCompact = useMediaQuery("(max-width: 1180px)");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [marketListOpen, setMarketListOpen] = useState(false);
  const [detailCollapsed, setDetailCollapsed] = useState(false);
  const [visibleLayers, setVisibleLayers] = useState<Record<MarketLayer, boolean>>({
    entries: true,
    exits: true,
    supportResistance: true,
    liquidity: false,
    walls: false,
    candidates: true,
    rejected: false,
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

  const statusTone = selectedMarket?.hasPosition ? "info" : selectedMarket?.hasCandidate ? "warning" : "neutral";

  const listContent = (
    <>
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
        {visibleMarkets.length ? visibleMarkets.map((item) => (
          <button
            key={item.symbol}
            type="button"
            className={`marketRow ${item.symbol === selectedSymbol ? "active" : ""}`}
            onClick={() => {
              onSelectSymbol(item.symbol);
              setMarketListOpen(false);
            }}
          >
            <div>
              <strong>{item.symbol}</strong>
              <span>{humanizeKey(item.status)}</span>
            </div>
            <div>
              <strong>{formatPrice(item.price)}</strong>
              <span>{formatPercent(item.changePct)}</span>
            </div>
            <div>
              <Badge tone={item.side === "long" ? "positive" : item.side === "short" ? "negative" : "neutral"}>
                {item.side ? item.side.toUpperCase() : "WATCH"}
              </Badge>
              <span>{formatNumber(item.score, 2)}</span>
            </div>
          </button>
        )) : (
          <EmptyState title="Список порожній" description="Поточний фільтр нічого не повернув. Спробуйте інший режим або пошук." />
        )}
      </div>
    </>
  );

  return (
    <div className="marketLayout">
      {!isCompact ? (
        <aside className="marketListPanel">
          {listContent}
        </aside>
      ) : null}

      <section className="marketMain">
        <Panel
          title="Ринок"
          subtitle="5m-графік з entry/exit/candidate-рівнями і швидким поясненням, чому бот увійшов або не увійшов."
          actions={
            <div className="panelActionsRow">
              {isCompact ? (
                <button type="button" className="ghostButton" onClick={() => setMarketListOpen(true)}>
                  Символи
                </button>
              ) : null}
              <details className="layerPopover">
                <summary>Шари</summary>
                <div className="layerPopoverMenu">
                  {groupedLayers.map((group) => {
                    const enabled = group.layers.every((layer) => visibleLayers[layer]);
                    return (
                      <button
                        key={group.id}
                        type="button"
                        className={enabled ? "active" : ""}
                        onClick={() => {
                          setVisibleLayers((current) => {
                            const next = { ...current };
                            for (const layer of group.layers) {
                              next[layer] = !enabled;
                            }
                            return next;
                          });
                        }}
                      >
                        {group.label}
                      </button>
                    );
                  })}
                </div>
              </details>
              {!isCompact ? (
                <button type="button" className="ghostButton" onClick={() => setDetailCollapsed((value) => !value)}>
                  {detailCollapsed ? "Показати деталі" : "Сховати деталі"}
                </button>
              ) : null}
            </div>
          }
        >
          <div className="marketHero">
            <div className="marketHeroMain">
              <div className="marketHeroTitle">
                <h2>{selectedSymbol}</h2>
                <div className="marketHeroMeta">
                  <Badge tone={selectedMarket?.side === "long" ? "positive" : selectedMarket?.side === "short" ? "negative" : "neutral"}>
                    {selectedMarket?.side ? selectedMarket.side.toUpperCase() : "WATCH"}
                  </Badge>
                  <Badge tone={statusTone}>{selectedMarket?.hasPosition ? "Є позиція" : selectedMarket?.hasCandidate ? "Є candidate" : "Спостереження"}</Badge>
                  <Badge tone="info">{typeof marketDetail?.regime === "string" ? marketDetail.regime : humanizeKey(String(marketDetail?.regime?.["regime"] || selectedMarket?.h1Regime || "—"))}</Badge>
                </div>
              </div>

              <div className="marketStatsStrip">
                <MarketStat label="Current price" value={formatPrice(marketDetail?.price ?? selectedMarket?.price)} />
                <MarketStat label="24h change" value={formatPercent(selectedMarket?.changePct)} tone={selectedMarket && selectedMarket.changePct < 0 ? "negative" : "positive"} />
                <MarketStat label="Turnover" value={formatCompactCurrency(marketDetail?.turnoverUsd ?? selectedMarket?.turnoverUsd)} />
                <MarketStat label="Signal score" value={formatNumber(selectedMarket?.score, 2)} />
                <MarketStat label="Market regime" value={typeof marketDetail?.regime === "string" ? marketDetail.regime : humanizeKey(String(selectedMarket?.h1Regime || "—"))} />
                <MarketStat label="Status" value={humanizeKey(selectedMarket?.status || "watch")} />
              </div>
            </div>

            <MarketChart
              candles={marketCandles}
              markers={marketMarkers}
              visibleLayers={visibleLayers}
              signalDetail={selectedSignal}
              tradeDetail={selectedTrade}
              onSelectSignal={onSelectSignal}
              onSelectTrade={onSelectTrade}
            />
          </div>
        </Panel>
      </section>

      {!isCompact ? (
        <section className={`marketSide ${detailCollapsed ? "collapsed" : ""}`}>
          <SignalReasonPanel signal={selectedSignal} trade={selectedTrade} />
        </section>
      ) : null}

      <Drawer open={isCompact && marketListOpen} title="Список монет" onClose={() => setMarketListOpen(false)}>
        {listContent}
      </Drawer>

    </div>
  );
}

function MarketStat({
  label,
  value,
  tone = "neutral"
}: {
  label: string;
  value: string;
  tone?: "neutral" | "positive" | "negative";
}) {
  return (
    <div className={`marketStat tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
