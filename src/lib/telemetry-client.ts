import type {
  AnalyticsResponse,
  MarketCandlesResponse,
  MarketDetailResponse,
  MarketListResponse,
  MarketMarkersResponse,
  RuntimePayload,
  SignalDetailResponse,
  TradeDetailResponse
} from "../types/telemetry";

export type DashboardState = {
  status: "idle" | "loading" | "refreshing" | "ready" | "error";
  offline: boolean;
  lastSuccessfulAt: number | null;
  lastError: string | null;
  latencyMs: number | null;
  runtime: RuntimePayload | null;
  analytics: AnalyticsResponse | null;
  marketList: MarketListResponse | null;
};

let resolvedApiBaseUrl: string | null = null;
let runtimeConfigPromise: Promise<string> | null = null;

export function defaultApiBaseUrl(): string {
  return resolvedApiBaseUrl || String(import.meta.env.VITE_API_BASE_URL || "").trim();
}

export async function resolveApiBaseUrl(): Promise<string> {
  if (resolvedApiBaseUrl) {
    return resolvedApiBaseUrl;
  }

  if (!runtimeConfigPromise) {
    runtimeConfigPromise = (async () => {
      const runtimeConfigUrl = new URL(`${import.meta.env.BASE_URL}runtime-config.json`, globalThis.location?.origin || "http://localhost").toString();

      try {
        const response = await fetch(runtimeConfigUrl, { cache: "no-store" });
        if (response.ok) {
          const payload = await response.json() as { apiBaseUrl?: string };
          const configured = String(payload.apiBaseUrl || "").trim();
          if (configured) {
            resolvedApiBaseUrl = configured;
            return configured;
          }
        }
      } catch {
      }

      const fallback = String(import.meta.env.VITE_API_BASE_URL || "").trim();
      if (fallback) {
        resolvedApiBaseUrl = fallback;
        return fallback;
      }

      throw new Error("missing_api_base_url");
    })();
  }

  return runtimeConfigPromise;
}

export function createDashboardState(): DashboardState {
  return {
    status: "idle",
    offline: false,
    lastSuccessfulAt: null,
    lastError: null,
    latencyMs: null,
    runtime: null,
    analytics: null,
    marketList: null
  };
}

export function reduceDashboardState(state: DashboardState, event: DashboardEvent): DashboardState {
  if (event.type === "request") {
    return {
      ...state,
      status: state.runtime ? "refreshing" : "loading",
      lastError: null
    };
  }

  if (event.type === "success") {
    return {
      ...state,
      status: "ready",
      offline: false,
      lastError: null,
      latencyMs: event.latencyMs,
      runtime: event.runtime,
      analytics: event.analytics,
      marketList: event.marketList,
      lastSuccessfulAt: event.receivedAt
    };
  }

  if (event.type === "offline") {
    return {
      ...state,
      status: state.runtime ? "ready" : "error",
      offline: true,
      lastError: event.message || "BOT OFFLINE"
    };
  }

  return state;
}

type DashboardEvent =
  | { type: "request" }
  | { type: "success"; runtime: RuntimePayload; analytics: AnalyticsResponse; marketList: MarketListResponse; latencyMs: number; receivedAt: number }
  | { type: "offline"; message?: string };

export async function fetchBootstrapData(): Promise<{
  runtime: RuntimePayload;
  analytics: AnalyticsResponse;
  marketList: MarketListResponse;
  latencyMs: number;
  receivedAt: number;
}> {
  const baseUrl = await resolveApiBaseUrl();
  const startedAt = Date.now();
  const [runtime, analytics, marketList] = await Promise.all([
    fetchJson<RuntimePayload>(`${baseUrl}/api/runtime`),
    fetchJson<AnalyticsResponse>(`${baseUrl}/api/analytics`),
    fetchJson<MarketListResponse>(`${baseUrl}/api/market`)
  ]);
  return {
    runtime,
    analytics,
    marketList,
    latencyMs: Date.now() - startedAt,
    receivedAt: Date.now()
  };
}

export async function fetchMarketDetail(symbol: string): Promise<MarketDetailResponse> {
  return fetchJson<MarketDetailResponse>(`${await resolveApiBaseUrl()}/api/market/${encodeURIComponent(symbol)}`);
}

export async function fetchMarketCandles(symbol: string, interval = "5m", limit = 500): Promise<MarketCandlesResponse> {
  const url = new URL(`${await resolveApiBaseUrl()}/api/market/${encodeURIComponent(symbol)}/candles`);
  url.searchParams.set("interval", interval);
  url.searchParams.set("limit", String(limit));
  return fetchJson<MarketCandlesResponse>(url.toString());
}

export async function fetchMarketMarkers(symbol: string): Promise<MarketMarkersResponse> {
  return fetchJson<MarketMarkersResponse>(`${await resolveApiBaseUrl()}/api/market/${encodeURIComponent(symbol)}/markers`);
}

export async function fetchSignalDetail(signalId: string): Promise<SignalDetailResponse> {
  return fetchJson<SignalDetailResponse>(`${await resolveApiBaseUrl()}/api/signals/${encodeURIComponent(signalId)}`);
}

export async function fetchTradeDetail(tradeId: string): Promise<TradeDetailResponse> {
  return fetchJson<TradeDetailResponse>(`${await resolveApiBaseUrl()}/api/trades/${encodeURIComponent(tradeId)}`);
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    cache: "no-store"
  });
  if (!response.ok) {
    throw new Error(`request_failed_${response.status}`);
  }
  return response.json() as Promise<T>;
}
