import { useEffect, useMemo, useReducer, useState } from "react";
import {
  createDashboardState,
  fetchBootstrapData,
  fetchMarketCandles,
  fetchMarketDetail,
  fetchMarketMarkers,
  fetchSignalDetail,
  fetchTradeDetail,
  reduceDashboardState
} from "../lib/telemetry-client";
import type {
  MarketCandlesResponse,
  MarketDetailResponse,
  MarketListItem,
  MarketMarkersResponse,
  SignalDetailResponse,
  TradeDetailResponse
} from "../types/telemetry";

export function useTerminalData() {
  const [state, dispatch] = useReducer(reduceDashboardState, undefined, createDashboardState);
  const [selectedSymbol, setSelectedSymbol] = useState<string>("BTCUSDT");
  const [marketDetail, setMarketDetail] = useState<MarketDetailResponse | null>(null);
  const [marketCandles, setMarketCandles] = useState<MarketCandlesResponse | null>(null);
  const [marketMarkers, setMarketMarkers] = useState<MarketMarkersResponse | null>(null);
  const [selectedSignal, setSelectedSignal] = useState<SignalDetailResponse | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<TradeDetailResponse | null>(null);
  const [marketLoading, setMarketLoading] = useState<boolean>(true);

  useEffect(() => {
    let disposed = false;

    const load = async () => {
      dispatch({ type: "request" });
      try {
        const payload = await fetchBootstrapData();
        if (disposed) return;
        dispatch({ type: "success", ...payload });
      } catch {
        if (disposed) return;
        dispatch({ type: "offline", message: "BOT OFFLINE" });
      }
    };

    load();
    const timer = window.setInterval(load, 5000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const firstMarket = state.marketList?.items[0]?.symbol;
    if (!selectedSymbol && firstMarket) {
      setSelectedSymbol(firstMarket);
    }
  }, [selectedSymbol, state.marketList]);

  useEffect(() => {
    if (!selectedSymbol) return undefined;
    let disposed = false;

    const loadMarket = async () => {
      setMarketLoading(true);
      try {
        const [detail, candles, markers] = await Promise.all([
          fetchMarketDetail(selectedSymbol),
          fetchMarketCandles(selectedSymbol),
          fetchMarketMarkers(selectedSymbol)
        ]);
        if (disposed) return;
        setMarketDetail(detail);
        setMarketCandles(candles);
        setMarketMarkers(markers);
      } finally {
        if (!disposed) setMarketLoading(false);
      }
    };

    loadMarket();
    const timer = window.setInterval(loadMarket, 3000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [selectedSymbol]);

  const selectSignal = async (signalId: string | null) => {
    setSelectedTrade(null);
    if (!signalId) {
      setSelectedSignal(null);
      return;
    }
    const detail = await fetchSignalDetail(signalId);
    setSelectedSignal(detail);
  };

  const selectTrade = async (tradeId: string | null) => {
    setSelectedSignal(null);
    if (!tradeId) {
      setSelectedTrade(null);
      return;
    }
    const detail = await fetchTradeDetail(tradeId);
    setSelectedTrade(detail);
  };

  const selectedMarket = useMemo<MarketListItem | null>(() => {
    return state.marketList?.items.find((item) => item.symbol === selectedSymbol) || null;
  }, [selectedSymbol, state.marketList]);

  return {
    state,
    selectedSymbol,
    setSelectedSymbol,
    selectedMarket,
    marketDetail,
    marketCandles,
    marketMarkers,
    selectedSignal,
    selectedTrade,
    marketLoading,
    selectSignal,
    selectTrade
  };
}
