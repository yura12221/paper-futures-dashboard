export const DASHBOARD_TOKEN_KEY = "paper-futures-dashboard-token";

export function defaultApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8787";
}

export function loadStoredToken() {
  return sessionStorage.getItem(DASHBOARD_TOKEN_KEY) || "";
}

export function persistToken(token) {
  sessionStorage.setItem(DASHBOARD_TOKEN_KEY, token);
}

export function clearStoredToken() {
  sessionStorage.removeItem(DASHBOARD_TOKEN_KEY);
}

export function createDashboardState() {
  return {
    status: "idle",
    offline: false,
    unauthorized: false,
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
      unauthorized: false,
      lastError: null
    };
  }

  if (event.type === "success") {
    return {
      ...state,
      status: "ready",
      offline: false,
      unauthorized: false,
      lastError: null,
      latencyMs: event.latencyMs,
      data: event.data,
      lastSuccessfulAt: event.receivedAt
    };
  }

  if (event.type === "unauthorized") {
    return {
      ...state,
      status: "error",
      unauthorized: true,
      offline: false,
      lastError: "Невірний або відсутній token."
    };
  }

  if (event.type === "offline") {
    return {
      ...state,
      status: state.data ? "ready" : "error",
      offline: true,
      unauthorized: false,
      lastError: event.message || "BOT OFFLINE"
    };
  }

  return state;
}

export async function fetchRuntimeData(token) {
  const startedAt = Date.now();
  const response = await fetch(`${defaultApiBaseUrl()}/api/runtime`, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (response.status === 401) {
    const error = new Error("unauthorized");
    error.code = 401;
    throw error;
  }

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
