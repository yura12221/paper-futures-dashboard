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

type NormalizedCandle = {
  time: Time;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

function normalizeEpochSeconds(value: number | null | undefined): number | null {
  if (!value) return null;
  return value > 1_000_000_000_000 ? Math.floor(value / 1000) : Math.floor(value);
}

function nearestIndex(values: number[], target: number): number {
  if (!values.length) return 0;
  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < values.length; index += 1) {
    const distance = Math.abs(values[index] - target);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }
  return bestIndex;
}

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
  onSelectSignal: (signalId: string | null) => void;
  onSelectTrade: (tradeId: string | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const markerPluginRef = useRef<ReturnType<typeof createSeriesMarkers<Time>> | null>(null);
  const levelLinesRef = useRef<IPriceLine[]>([]);
  const selectionLinesRef = useRef<IPriceLine[]>([]);
  const latestChartMarkersRef = useRef<ReturnType<typeof createChartMarkers>>([]);
  const previousCandlesRef = useRef<NormalizedCandle[]>([]);
  const previousSymbolRef = useRef<string | null>(null);
  const onSelectSignalRef = useRef(onSelectSignal);
  const onSelectTradeRef = useRef(onSelectTrade);
  const [hoveredMarker, setHoveredMarker] = useState<HoverState | null>(null);

  onSelectSignalRef.current = onSelectSignal;
  onSelectTradeRef.current = onSelectTrade;

  const chartMarkers = useMemo(
    () => (markers ? createChartMarkers(markers, visibleLayers, { signalId: signalDetail?.id, tradeId: tradeDetail?.id }) : []),
    [markers, signalDetail?.id, tradeDetail?.id, visibleLayers]
  );
  latestChartMarkersRef.current = chartMarkers;

  const normalizedCandles = useMemo<NormalizedCandle[]>(
    () => (candles?.candles || []).map((item) => ({
      time: item.time as Time,
      open: item.open,
      high: item.high,
      low: item.low,
      close: item.close,
      volume: item.volume
    })),
    [candles]
  );

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0b1220" },
        textColor: "#d6e4f0",
        attributionLogo: false
      },
      grid: {
        vertLines: { color: "rgba(118, 141, 163, 0.06)" },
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
      chart.applyOptions({ width: containerRef.current.clientWidth, height: 560 });
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    chart.subscribeCrosshairMove((event) => {
      if (!event.time) {
        setHoveredMarker(null);
        return;
      }

      const matched = latestChartMarkersRef.current.find((item) => item.time === event.time);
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

      const matched = latestChartMarkersRef.current.find((item) => item.time === event.time);
      if (!matched) return;

      if (matched.payload.linkedTradeId) {
        onSelectTradeRef.current(matched.payload.linkedTradeId);
      } else if (matched.payload.linkedSignalId) {
        onSelectSignalRef.current(matched.payload.linkedSignalId);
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
  }, []);

  useEffect(() => {
    if (!normalizedCandles.length || !candleSeriesRef.current || !volumeSeriesRef.current || !candles) return;

    const volumeData = normalizedCandles.map((item) => ({
      time: item.time,
      value: item.volume,
      color: item.close >= item.open ? "rgba(44,182,125,0.34)" : "rgba(239,83,80,0.34)"
    }));

    const previous = previousCandlesRef.current;
    const symbolChanged = previousSymbolRef.current !== candles.symbol;

    if (!previous.length || symbolChanged) {
      candleSeriesRef.current.setData(normalizedCandles);
      volumeSeriesRef.current.setData(volumeData);
      chartRef.current?.timeScale().fitContent();
    } else {
      const previousLast = previous[previous.length - 1];
      const nextLast = normalizedCandles[normalizedCandles.length - 1];
      const appended = normalizedCandles.length === previous.length + 1
        && previousLast?.time === normalizedCandles[normalizedCandles.length - 2]?.time;
      const updatedOnly = normalizedCandles.length === previous.length && previousLast?.time === nextLast?.time;

      if (updatedOnly && nextLast) {
        candleSeriesRef.current.update(nextLast);
        volumeSeriesRef.current.update(volumeData[volumeData.length - 1]);
      } else if (appended && nextLast) {
        const previousTail = normalizedCandles[normalizedCandles.length - 2];
        const previousVolumeTail = volumeData[volumeData.length - 2];
        if (previousTail && previousVolumeTail) {
          candleSeriesRef.current.update(previousTail);
          volumeSeriesRef.current.update(previousVolumeTail);
        }
        candleSeriesRef.current.update(nextLast);
        volumeSeriesRef.current.update(volumeData[volumeData.length - 1]);
      } else {
        candleSeriesRef.current.setData(normalizedCandles);
        volumeSeriesRef.current.setData(volumeData);
      }
    }

    previousCandlesRef.current = normalizedCandles;
    previousSymbolRef.current = candles.symbol;
  }, [candles, normalizedCandles]);

  useEffect(() => {
    if (!markerPluginRef.current) return;
    markerPluginRef.current.setMarkers(chartMarkers);
  }, [chartMarkers]);

  useEffect(() => {
    if (!volumeSeriesRef.current) return;
    volumeSeriesRef.current.applyOptions({ visible: visibleLayers.volume });
  }, [visibleLayers.volume]);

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
          color: level.type === "support" ? "rgba(44,182,125,0.55)" : "rgba(239,83,80,0.55)",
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
  }, [markers, visibleLayers.liquidity, visibleLayers.supportResistance, visibleLayers.walls]);

  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    if (!candleSeries) return;

    for (const line of selectionLinesRef.current) {
      candleSeries.removePriceLine(line);
    }
    selectionLinesRef.current = [];

    const payload = tradeDetail || signalDetail;
    if (!payload) return;

    const addLine = (
      price: number | null | undefined,
      color: string,
      title: string,
      style = LineStyle.Solid
    ) => {
      if (price == null) return;
      const line = candleSeries.createPriceLine({
        price,
        color,
        lineStyle: style,
        lineWidth: 1,
        axisLabelVisible: true,
        title
      });
      selectionLinesRef.current.push(line);
    };

    addLine(payload.entryPrice, "rgba(124, 199, 255, 0.8)", "ENTRY");
    addLine(payload.stopPrice, "rgba(239, 83, 80, 0.72)", "STOP", LineStyle.Dashed);
    addLine(tradeDetail ? tradeDetail.takePrice : signalDetail?.targetPrice, "rgba(44, 182, 125, 0.72)", "TARGET", LineStyle.Dashed);
    if (tradeDetail) {
      addLine(tradeDetail.exitPrice, "rgba(149, 170, 192, 0.72)", "EXIT", LineStyle.Dotted);
    }
  }, [signalDetail, tradeDetail]);

  useEffect(() => {
    if (!candles?.candles.length || !chartRef.current) return;
    const focusTime = tradeDetail
      ? normalizeEpochSeconds(tradeDetail.openedTimestamp)
      : normalizeEpochSeconds(signalDetail?.timestamp);
    if (!focusTime) return;

    const times = candles.candles.map((item) => item.time);
    const startTime = tradeDetail
      ? normalizeEpochSeconds(tradeDetail.timeline.find((item) => item.timestamp)?.timestamp) ?? focusTime
      : focusTime;
    const endTime = tradeDetail
      ? normalizeEpochSeconds(tradeDetail.closedTimestamp) ?? focusTime
      : focusTime;

    const fromIndex = nearestIndex(times, startTime);
    const toIndex = nearestIndex(times, endTime);
    chartRef.current.timeScale().setVisibleLogicalRange({
      from: Math.max(0, fromIndex - 18),
      to: Math.min(times.length + 8, toIndex + 22)
    });
  }, [candles, signalDetail, tradeDetail]);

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
