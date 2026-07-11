import { Suspense, lazy, useEffect, useState } from "react";
import { defaultApiBaseUrl, resolveApiBaseUrl } from "./lib/telemetry-client";
import { formatDateTime } from "./lib/formatters";
import { useTerminalData } from "./hooks/use-terminal-data";
import { useMediaQuery } from "./hooks/use-media-query";
import { Sidebar } from "./components/layout/Sidebar";
import { Topbar } from "./components/layout/Topbar";
import { OverviewPage } from "./pages/OverviewPage";
import { Drawer } from "./components/common/Drawer";
import { SignalReasonPanel } from "./components/market/SignalReasonPanel";
import { ErrorBoundary } from "./components/layout/ErrorBoundary";
import { EmptyState } from "./components/common/EmptyState";
import type { PageId } from "./types/telemetry";

const MarketPage = lazy(async () => ({ default: (await import("./pages/MarketPage")).MarketPage }));
const PositionsPage = lazy(async () => ({ default: (await import("./pages/PositionsPage")).PositionsPage }));
const CandidatesPage = lazy(async () => ({ default: (await import("./pages/CandidatesPage")).CandidatesPage }));
const TradesPage = lazy(async () => ({ default: (await import("./pages/TradesPage")).TradesPage }));
const EarlyAbortPage = lazy(async () => ({ default: (await import("./pages/EarlyAbortPage")).EarlyAbortPage }));
const RejectedSignalsPage = lazy(async () => ({ default: (await import("./pages/RejectedSignalsPage")).RejectedSignalsPage }));
const AnalyticsPage = lazy(async () => ({ default: (await import("./pages/AnalyticsPage")).AnalyticsPage }));
const SystemPage = lazy(async () => ({ default: (await import("./pages/SystemPage")).SystemPage }));

function PageFallback() {
  return <EmptyState title="Завантаження сторінки" description="Компоненти підтягуються окремо, щоб перший екран відкривався швидше." />;
}

export default function App() {
  const {
    state,
    selectedSymbol,
    setSelectedSymbol,
    selectedMarket,
    marketDetail,
    marketCandles,
    marketMarkers,
    selectedSignal,
    selectedTrade,
    selectSignal,
    selectTrade
  } = useTerminalData();
  const [page, setPage] = useState<PageId>("overview");
  const [cloudflareUrl, setCloudflareUrl] = useState<string>(defaultApiBaseUrl());
  const useGlobalDrawer = useMediaQuery("(max-width: 1180px)") || page !== "market";

  const runtime = state.runtime;
  const drawerOpen = Boolean(selectedSignal || selectedTrade) && useGlobalDrawer;

  useEffect(() => {
    let disposed = false;
    void resolveApiBaseUrl()
      .then((url) => {
        if (!disposed) setCloudflareUrl(url);
      })
      .catch(() => {
        if (!disposed) setCloudflareUrl(defaultApiBaseUrl());
      });

    return () => {
      disposed = true;
    };
  }, []);

  return (
    <ErrorBoundary>
      <div className="appShell">
        <Sidebar currentPage={page} onSelectPage={setPage} />
        <div className="appContent">
          <Topbar
            runtime={runtime}
            offline={state.offline}
            latencyMs={state.latencyMs}
            lastSuccessfulAt={state.lastSuccessfulAt}
            cloudflareUrl={cloudflareUrl}
          />

          <main className="pageContent">
            {!runtime || !state.marketList || !state.analytics ? (
              <EmptyState
                title={state.offline ? "BOT OFFLINE" : "Завантаження terminal UI"}
                description={
                  state.offline
                    ? `Останнє успішне оновлення: ${formatDateTime(state.lastSuccessfulAt)}. Дані не очищені, reconnect триває автоматично.`
                    : "Telemetry bootstrap, analytics і market summary ще не прийшли."
                }
              />
            ) : null}

            {runtime && state.marketList && state.analytics ? (
              <Suspense fallback={<PageFallback />}>
                {page === "overview" ? (
                  <OverviewPage
                    runtime={runtime}
                    offline={state.offline}
                    latencyMs={state.latencyMs}
                    onSelectSignal={(signalId) => { void selectSignal(signalId); }}
                    onSelectTrade={(tradeId) => { void selectTrade(tradeId); }}
                  />
                ) : null}
                {page === "market" ? (
                  <MarketPage
                    markets={state.marketList.items}
                    selectedSymbol={selectedSymbol}
                    selectedMarket={selectedMarket}
                    onSelectSymbol={setSelectedSymbol}
                    marketDetail={marketDetail}
                    marketCandles={marketCandles}
                    marketMarkers={marketMarkers}
                    selectedSignal={selectedSignal}
                    selectedTrade={selectedTrade}
                    onSelectSignal={(signalId) => { void selectSignal(signalId); }}
                    onSelectTrade={(tradeId) => { void selectTrade(tradeId); }}
                  />
                ) : null}
                {page === "positions" ? (
                  <PositionsPage rows={runtime.positions} onSelectSignal={(signalId) => { void selectSignal(signalId); }} />
                ) : null}
                {page === "candidates" ? (
                  <CandidatesPage rows={[...runtime.candidates.active, ...runtime.candidates.recent]} onSelectSignal={(signalId) => { void selectSignal(signalId); }} />
                ) : null}
                {page === "trades" ? (
                  <TradesPage rows={runtime.trades.items} onSelectTrade={(tradeId) => { void selectTrade(tradeId); }} />
                ) : null}
                {page === "early-abort" ? <EarlyAbortPage payload={runtime.earlyAborts} /> : null}
                {page === "rejected" ? <RejectedSignalsPage rows={runtime.rejectedSignals.items} /> : null}
                {page === "analytics" ? <AnalyticsPage analytics={state.analytics} /> : null}
                {page === "system" ? <SystemPage runtime={runtime} cloudflareUrl={cloudflareUrl} /> : null}
              </Suspense>
            ) : null}
          </main>
        </div>

        <Drawer
          open={drawerOpen}
          title={selectedTrade ? `Угода ${selectedTrade.symbol}` : selectedSignal ? `Сигнал ${selectedSignal.symbol}` : "Деталі"}
          onClose={() => {
            void selectSignal(null);
            void selectTrade(null);
          }}
        >
          <SignalReasonPanel signal={selectedSignal} trade={selectedTrade} />
        </Drawer>
      </div>
    </ErrorBoundary>
  );
}
