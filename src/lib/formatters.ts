import type { FlowSnapshot } from "../types/telemetry";

export function formatCurrency(value: number | null | undefined, maximumFractionDigits = 2): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits
  }).format(value);
}

export function formatSignedCurrency(value: number | null | undefined, maximumFractionDigits = 2): string {
  if (value == null || Number.isNaN(value)) return "—";
  const absolute = formatCurrency(Math.abs(value), maximumFractionDigits);
  if (value > 0) return `+${absolute}`;
  if (value < 0) return `-${absolute}`;
  return absolute;
}

export function formatCompactCurrency(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("uk-UA", {
    notation: "compact",
    maximumFractionDigits: 2
  }).format(value);
}

export function formatNumber(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return "—";
  return Number(value).toFixed(digits);
}

export function formatPercent(value: number | null | undefined, multiplier = 100): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${(value * multiplier).toFixed(2)}%`;
}

export function formatPrice(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  const digits = value >= 1000 ? 2 : value >= 1 ? 4 : 6;
  return new Intl.NumberFormat("uk-UA", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

export function formatDateTime(value: number | null | undefined, short = false): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("uk-UA", {
    year: short ? undefined : "numeric",
    month: short ? "2-digit" : "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: short ? undefined : "2-digit"
  }).format(new Date(value));
}

export function formatDuration(value: number | null | undefined): string {
  if (!value) return "—";
  const totalSeconds = Math.floor(value / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}г ${minutes}хв`;
  if (minutes > 0) return `${minutes}хв ${seconds}с`;
  return `${seconds}с`;
}

export function joinReasons(values: string[] | null | undefined): string {
  return values && values.length ? values.join(", ") : "—";
}

export function deltaTone(value: number | null | undefined): "positive" | "negative" | "neutral" {
  if ((value || 0) > 0) return "positive";
  if ((value || 0) < 0) return "negative";
  return "neutral";
}

export function flowSummary(flow: FlowSnapshot): string {
  if (!flow) return "Немає flow-даних";
  return `Flow ${formatNumber(flow.flowScore, 2)} · Δ ${formatNumber(flow.tradeDelta, 2)} · Imb ${formatNumber(flow.imbalance, 2)}`;
}

export function compactStatusLabel(value: string | null | undefined): string {
  return value ? value.replaceAll("_", " ") : "—";
}

export function explainMetric(label: string, text: string): string {
  return `${label}: ${text}`;
}
