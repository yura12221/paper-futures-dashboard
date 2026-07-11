export function defaultApiBaseUrl() {
  return String(import.meta.env.VITE_API_BASE_URL || "").trim();
}

export function createDashboardState() {
  return {
    status: "idle",
    offline: false,
    lastSuccessfulAt: null,
    lastError: null,
    latencyMs: null,
    data: null
  };
}

export function reduceDashboardState(state, event) {
  if (event.type === "request") {
    return {
      ...state,
      status: state.data ? "refreshing" : "loading",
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
      data: event.data,
      lastSuccessfulAt: event.receivedAt
    };
  }

  if (event.type === "offline") {
    return {
      ...state,
      status: state.data ? "ready" : "error",
      offline: true,
      lastError: event.message || "BOT OFFLINE"
    };
  }

  return state;
}

export async function fetchRuntimeData() {
  const baseUrl = defaultApiBaseUrl();
  if (!baseUrl) {
    const error = new Error("missing_api_base_url");
    error.code = "MISSING_API_BASE_URL";
    throw error;
  }

  const startedAt = Date.now();
  const response = await fetch(`${baseUrl}/api/runtime`, {
    cache: "no-store"
  });

  if (!response.ok) {
    const error = new Error(`request_failed_${response.status}`);
    error.code = response.status;
    throw error;
  }

  return {
    data: await response.json(),
    latencyMs: Date.now() - startedAt,
    receivedAt: Date.now()
  };
}
