import { useEffect, useMemo, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineStyle,
  createChart,
  createSeriesMarkers
} from "lightweight-charts";
import type { IChartApi, IPriceLine, ISeriesApi, Time } from "lightweight-charts";
import { createChartMarkers } from "../../lib/market-markers";
import type {
  MarketCandlesResponse,
  MarketLayer,
  MarketMarkersResponse,
  SignalDetailResponse,
  TradeDetailResponse
} from "../../types/telemetry";
import { formatCurrency, formatDateTime, formatNumber, formatPrice } from "../../lib/formatters";
import { EmptyState } from "../common/EmptyState";

type HoverState = {
  markerId: string;
  text: string;
  price: number | null;
  time: number | null;
};

export function MarketChart({
  candles,
  markers,
  visibleLayers,
  signalDetail,
  tradeDetail,
  onSelectSignal,
  onSelectTrade
}: {
  candles: MarketCandlesResponse | null;
  markers: MarketMarkersResponse | null;
  visibleLayers: Record<MarketLayer, boolean>;
  signalDetail: SignalDetailResponse | null;
  tradeDetail: TradeDetailResponse | null;
  onSelectSignal: (signalId: string) => void;
  onSelectTrade: (tradeId: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const markerPluginRef = useRef<ReturnType<typeof createSeriesMarkers<Time>> | null>(null);
  const levelLinesRef = useRef<IPriceLine[]>([]);
  const [hoveredMarker, setHoveredMarker] = useState<HoverState | null>(null);

  const chartMarkers = useMemo(
    () => (markers ? createChartMarkers(markers, visibleLayers) : []),
    [markers, visibleLayers]
  );

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#08111b" },
        textColor: "#d6e4f0",
        attributionLogo: false
      },
      grid: {
        vertLines: { color: "rgba(118, 141, 163, 0.08)" },
        horzLines: { color: "rgba(118, 141, 163, 0.08)" }
      },
      rightPriceScale: {
        borderColor: "rgba(118, 141, 163, 0.18)"
      },
      timeScale: {
        borderColor: "rgba(118, 141, 163, 0.18)",
        timeVisible: true,
        secondsVisible: false
      },
      crosshair: {
        mode: CrosshairMode.MagnetOHLC
      }
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#2cb67d",
      downColor: "#ef5350",
      wickUpColor: "#2cb67d",
      wickDownColor: "#ef5350",
      borderVisible: false
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
      color: "#2f6fed"
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.82,
        bottom: 0
      }
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;
    markerPluginRef.current = createSeriesMarkers(candleSeries, []);

    const handleResize = () => {
      if (!containerRef.current) return;
      chart.applyOptions({ width: containerRef.current.clientWidth, height: 520 });
    };
    handleResize();
    window.addEventListener("resize", handleResize);

    chart.subscribeCrosshairMove((event) => {
      if (!event.time) {
        setHoveredMarker(null);
        return;
      }
      const matched = chartMarkers.find((item) => item.time === event.time);
      if (!matched) {
        setHoveredMarker(null);
        return;
      }
      setHoveredMarker({
        markerId: matched.payload.linkedTradeId || matched.payload.linkedSignalId || matched.id,
        text: matched.text,
        price: matched.payload.price,
        time: matched.payload.time
      });
    });

    chart.subscribeClick((event) => {
      if (!event.time) return;
      const matched = chartMarkers.find((item) => item.time === event.time);
      if (!matched) return;
      if (matched.payload.linkedTradeId) {
        onSelectTrade(matched.payload.linkedTradeId);
      } else if (matched.payload.linkedSignalId) {
        onSelectSignal(matched.payload.linkedSignalId);
      }
      setHoveredMarker({
        markerId: matched.payload.linkedTradeId || matched.payload.linkedSignalId || matched.id,
        text: matched.text,
        price: matched.payload.price,
        time: matched.payload.time
      });
    });

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
      markerPluginRef.current = null;
    };
  }, [chartMarkers, onSelectSignal, onSelectTrade]);

  useEffect(() => {
    if (!candles || !candleSeriesRef.current || !volumeSeriesRef.current) return;
    candleSeriesRef.current.setData(
      candles.candles.map((item) => ({
        ...item,
        time: item.time as Time
      }))
    );
    volumeSeriesRef.current.setData(
      candles.candles.map((item) => ({
        time: item.time as Time,
        value: item.volume,
        color: item.close >= item.open ? "rgba(44,182,125,0.38)" : "rgba(239,83,80,0.38)"
      }))
    );
    chartRef.current?.timeScale().fitContent();
  }, [candles]);

  useEffect(() => {
    if (!markerPluginRef.current) return;
    markerPluginRef.current.setMarkers(chartMarkers);
  }, [chartMarkers]);

  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    if (!candleSeries || !markers) return;
    for (const line of levelLinesRef.current) {
      candleSeries.removePriceLine(line);
    }
    levelLinesRef.current = [];

    if (visibleLayers.supportResistance) {
      for (const level of markers.supportResistance) {
        const line = candleSeries.createPriceLine({
          price: level.price,
          color: level.type === "support" ? "rgba(44,182,125,0.6)" : "rgba(239,83,80,0.6)",
          lineStyle: LineStyle.Dashed,
          lineWidth: 1,
          axisLabelVisible: true,
          title: level.type === "support" ? "SUP" : "RES"
        });
        levelLinesRef.current.push(line);
      }
    }

    if (visibleLayers.liquidity) {
      for (const zone of markers.liquidity.slice(0, 6)) {
        const line = candleSeries.createPriceLine({
          price: zone.price,
          color: "rgba(250, 176, 5, 0.45)",
          lineStyle: LineStyle.Dotted,
          lineWidth: 1,
          axisLabelVisible: false,
          title: "LQ"
        });
        levelLinesRef.current.push(line);
      }
    }

    if (visibleLayers.walls) {
      for (const wall of markers.walls.slice(0, 6)) {
        const line = candleSeries.createPriceLine({
          price: wall.price,
          color: wall.side === "bid" ? "rgba(44,182,125,0.35)" : "rgba(239,83,80,0.35)",
          lineStyle: LineStyle.SparseDotted,
          lineWidth: 1,
          axisLabelVisible: false,
          title: "W"
        });
        levelLinesRef.current.push(line);
      }
    }
  }, [markers, visibleLayers]);

  const detail = tradeDetail || signalDetail;

  if (!candles) {
    return <EmptyState title="Немає candles" description="Telemetry ще не повернула історію свічок для вибраного символу." />;
  }

  return (
    <div className="marketChart">
      <div ref={containerRef} className="chartCanvas" />
      {hoveredMarker ? (
        <div className="chartTooltip">
          <strong>{detail?.symbol || candles.symbol} · {hoveredMarker.text}</strong>
          <span>{formatDateTime((hoveredMarker.time || 0) * 1000)}</span>
          <span>Ціна: {formatPrice(hoveredMarker.price)}</span>
          {detail ? (
            <>
              <span>Score: {formatNumber(detail.score, 2)}</span>
              <span>R:R: {formatNumber(detail.rr, 2)}</span>
              <span>Fees: {formatCurrency("fees" in detail ? detail.fees : detail.expectedFeeUsd)}</span>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
