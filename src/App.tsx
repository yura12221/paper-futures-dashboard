import { useEffect, useState } from "react";
import { defaultApiBaseUrl, resolveApiBaseUrl } from "./lib/telemetry-client";
import { formatDateTime } from "./lib/formatters";
import { useTerminalData } from "./hooks/use-terminal-data";
import { Sidebar } from "./components/layout/Sidebar";
import { Topbar } from "./components/layout/Topbar";
import { OverviewPage } from "./pages/OverviewPage";
import { MarketPage } from "./pages/MarketPage";
import { PositionsPage } from "./pages/PositionsPage";
import { CandidatesPage } from "./pages/CandidatesPage";
import { TradesPage } from "./pages/TradesPage";
import { EarlyAbortPage } from "./pages/EarlyAbortPage";
import { RejectedSignalsPage } from "./pages/RejectedSignalsPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { SystemPage } from "./pages/SystemPage";
import { Drawer } from "./components/common/Drawer";
import { SignalReasonPanel } from "./components/market/SignalReasonPanel";
import { ErrorBoundary } from "./components/layout/ErrorBoundary";
import { EmptyState } from "./components/common/EmptyState";
import type { PageId } from "./types/telemetry";

export default function App() {
  const {
    state,
    selectedSymbol,
    setSelectedSymbol,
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

  const runtime = state.runtime;
  const drawerOpen = Boolean(selectedSignal || selectedTrade);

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
                    ? `Останнє успішне оновлення: ${formatDateTime(state.lastSuccessfulAt)}. Дані не скинуті, reconnect триває автоматично.`
                    : "Telemetry bootstrap, analytics і market summary ще не прийшли."
                }
              />
            ) : null}

            {runtime && state.marketList && state.analytics ? (
              <>
                {page === "overview" ? <OverviewPage runtime={runtime} /> : null}
                {page === "market" ? (
                  <MarketPage
                    markets={state.marketList.items}
                    selectedSymbol={selectedSymbol}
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
                  <CandidatesPage rows={[...runtime.candidates.active, ...runtime.candidates.recent]} />
                ) : null}
                {page === "trades" ? (
                  <TradesPage rows={runtime.trades.items} onSelectTrade={(tradeId) => { void selectTrade(tradeId); }} />
                ) : null}
                {page === "early-abort" ? <EarlyAbortPage payload={runtime.earlyAborts} /> : null}
                {page === "rejected" ? <RejectedSignalsPage rows={runtime.rejectedSignals.items} /> : null}
                {page === "analytics" ? <AnalyticsPage analytics={state.analytics} /> : null}
                {page === "system" ? <SystemPage runtime={runtime} /> : null}
              </>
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
