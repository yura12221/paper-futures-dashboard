import type { Time } from "lightweight-charts";
import type { MarketLayer, MarketMarkerItem, MarketMarkersResponse, NamedValue } from "../types/telemetry";

export type ChartMarker = {
  id: string;
  time: Time;
  position: "aboveBar" | "belowBar" | "inBar";
  color: string;
  shape: "circle" | "square" | "arrowUp" | "arrowDown";
  text: string;
  payload: MarketMarkerItem;
  selected: boolean;
};

export function createChartMarkers(
  markers: MarketMarkersResponse,
  visibleLayers: Record<MarketLayer, boolean>,
  selected?: { signalId?: string | null; tradeId?: string | null }
): ChartMarker[] {
  const items: ChartMarker[] = [];
  const selectedSignalId = selected?.signalId || null;
  const selectedTradeId = selected?.tradeId || null;

  if (visibleLayers.entries) {
    for (const marker of markers.entries.filter(hasMarkerTime)) {
      const isSelected = marker.linkedTradeId === selectedTradeId || marker.linkedSignalId === selectedSignalId;
      items.push({
        id: marker.id,
        time: marker.time as Time,
        position: marker.side === "long" ? "belowBar" : "aboveBar",
        color: isSelected ? "#7cc7ff" : marker.side === "long" ? "#2cb67d" : "#ef5350",
        shape: marker.side === "long" ? "arrowUp" : "arrowDown",
        text: marker.side === "long" ? "LONG" : "SHORT",
        payload: marker,
        selected: isSelected
      });
    }
  }

  if (visibleLayers.exits) {
    for (const marker of markers.exits.filter(hasMarkerTime)) {
      const mapped = mapExitMarker(marker);
      const isSelected = marker.linkedTradeId === selectedTradeId || marker.linkedSignalId === selectedSignalId;
      items.push({
        id: marker.id,
        time: marker.time as Time,
        position: "inBar",
        color: isSelected ? "#7cc7ff" : mapped.color,
        shape: mapped.shape,
        text: mapped.text,
        payload: marker,
        selected: isSelected
      });
    }
  }

  if (visibleLayers.candidates || visibleLayers.rejected) {
    for (const marker of markers.candidates.filter(hasMarkerTime)) {
      const rejected = marker.type === "rejected";
      if (rejected && !visibleLayers.rejected) continue;
      if (!rejected && !visibleLayers.candidates) continue;
      const isSelected = marker.linkedTradeId === selectedTradeId || marker.linkedSignalId === selectedSignalId;
      items.push({
        id: marker.id,
        time: marker.time as Time,
        position: marker.side === "long" ? "belowBar" : "aboveBar",
        color: isSelected ? "#7cc7ff" : rejected ? "#7f8fa3" : "#f59f00",
        shape: rejected ? "square" : "circle",
        text: rejected ? "R" : "C",
        payload: marker,
        selected: isSelected
      });
    }
  }

  return items;
}

function mapExitMarker(marker: MarketMarkerItem): { color: string; shape: ChartMarker["shape"]; text: string } {
  if (marker.type === "take_profit") {
    return { color: "#2cb67d", shape: "square", text: "TP" };
  }
  if (marker.type === "stop_loss") {
    return { color: "#ef5350", shape: "square", text: "SL" };
  }
  if (marker.type === "early_abort") {
    return { color: "#ff922b", shape: "circle", text: "EA" };
  }
  return { color: "#7f8fa3", shape: "circle", text: marker.label || "EXIT" };
}

function hasMarkerTime(marker: MarketMarkerItem): marker is MarketMarkerItem & { time: number } {
  return marker.time != null;
}

export function topNamedValues(values: NamedValue[], limit = 8): NamedValue[] {
  return [...values]
    .sort((left, right) => Math.abs(right.value) - Math.abs(left.value))
    .slice(0, limit);
}
