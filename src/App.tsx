import { useEffect, useReducer, useState } from "react";
import type { ReactNode } from "react";
import {
  clearStoredToken,
  createDashboardState,
  defaultApiBaseUrl,
  fetchRuntimeData,
  loadStoredToken,
  persistToken,
  reduceDashboardState
} from "./lib/telemetry-client";

const pages = [
  "Огляд",
  "Відкриті позиції",
  "Кандидати",
  "Угоди",
  "Early abort",
  "Відхилені сигнали",
  "Аналітика",
  "Налаштування",
  "Стан системи"
] as const;

type PageName = typeof pages[number];

type RuntimePayload = {
  health?: any;
  overview?: any;
  positions?: any[];
  trades?: { items?: any[] };
  candidates?: { active?: any[]; recent?: any[] };
  rejectedSignals?: { items?: any[] };
  earlyAborts?: { items?: any[]; summary?: any };
  equity?: any;
  publicConfig?: any;
  system?: any;
};

export default function App() {
  const [page, setPage] = useState<PageName>("Огляд");
  const [tokenDraft, setTokenDraft] = useState(loadStoredToken());
  const [token, setToken] = useState(loadStoredToken());
  const [state, dispatch] = useReducer(reduceDashboardState, undefined, createDashboardState);

  useEffect(() => {
    if (!token) return undefined;

    let disposed = false;

    const load = async () => {
      dispatch({ type: "request" });
      try {
        const result = await fetchRuntimeData(token);
        if (disposed) return;
        dispatch({ type: "success", ...result });
      } catch (error) {
        if (disposed) return;
        if ((error as { code?: number }).code === 401) {
          dispatch({ type: "unauthorized" });
          return;
        }
        dispatch({ type: "offline", message: "BOT OFFLINE" });
      }
    };

    load();
    const timer = window.setInterval(load, 5000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [token]);

  const runtime = (state.data || {}) as RuntimePayload;
  const overview = runtime.overview || {};
  const positions = runtime.positions || [];
  const trades = runtime.trades?.items || [];
  const candidates = runtime.candidates?.active || [];
  const recentCandidates = runtime.candidates?.recent || [];
  const rejectedSignals = runtime.rejectedSignals?.items || [];
  const earlyAborts = runtime.earlyAborts?.items || [];
  const earlyAbortSummary = runtime.earlyAborts?.summary || {};
  const equity = runtime.equity || {};
  const publicConfig = runtime.publicConfig || {};
  const system = runtime.system || {};

  const connect = () => {
    const clean = tokenDraft.trim();
    if (!clean) return;
    persistToken(clean);
    setToken(clean);
  };

  const logout = () => {
    clearStoredToken();
    setToken("");
    setTokenDraft("");
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="eyebrow">PAPER TRADING</span>
          <h1>Futures Bot</h1>
          <p>Read-only dashboard через GitHub Pages</p>
        </div>

        <div className={`statusPanel ${state.offline ? "offline" : ""}`}>
          <div>
            <span className="statusLabel">Статус</span>
            <strong>{state.offline ? "BOT OFFLINE" : token ? "ПІДКЛЮЧЕНО" : "ТОKEN ПОТРІБЕН"}</strong>
          </div>
          <div>
            <span className="statusLabel">API</span>
            <strong className="mono">{defaultApiBaseUrl()}</strong>
          </div>
          <div>
            <span className="statusLabel">Останнє оновлення</span>
            <strong>{formatDateTime(state.lastSuccessfulAt)}</strong>
          </div>
          <div>
            <span className="statusLabel">Латентність API</span>
            <strong>{state.latencyMs != null ? `${state.latencyMs} мс` : "—"}</strong>
          </div>
        </div>

        <div className="authPanel">
          <label htmlFor="tokenInput">DASHBOARD_READ_TOKEN</label>
          <input
            id="tokenInput"
            type="password"
            value={tokenDraft}
            onChange={(event) => setTokenDraft(event.target.value)}
            placeholder="Введіть read-only token"
          />
          <div className="authActions">
            <button type="button" onClick={connect}>Підключити</button>
            <button type="button" className="ghost" onClick={logout}>Вийти / очистити token</button>
          </div>
          {state.unauthorized ? <p className="errorText">API відхилив token.</p> : null}
          {state.offline ? <p className="errorText">Останні значення збережені локально в сесії вкладки.</p> : null}
        </div>

        <nav className="pageNav" aria-label="Навігація">
          {pages.map((item) => (
            <button
              key={item}
              type="button"
              className={item === page ? "active" : ""}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        <header className="topHeader">
          <div>
            <span className="eyebrow">PAPER TRADING</span>
            <h2>{page}</h2>
            <p className="muted">
              Live trading вимкнений. GitHub Pages працює тільки як статичний read-only інтерфейс.
            </p>
          </div>
          <div className="modeBadge">{state.offline ? "BOT OFFLINE" : "READ ONLY"}</div>
        </header>

        {!token ? (
          <EmptyState />
        ) : (
          <>
            {page === "Огляд" ? (
              <>
                <section className="cardGrid">
                  <MetricCard label="Баланс" value={formatUsd(overview.paperBalance)} />
                  <MetricCard label="Net PnL" value={formatSignedUsd(overview.netPnl)} tone={toneByNumber(overview.netPnl)} />
                  <MetricCard label="PnL сьогодні" value={formatSignedUsd(overview.pnlToday)} tone={toneByNumber(overview.pnlToday)} />
                  <MetricCard label="Відкриті позиції" value={String(overview.openPositionsCount ?? 0)} />
                  <MetricCard label="Win rate" value={formatPercent(overview.winRate)} />
                  <MetricCard label="Total fees" value={formatUsd(overview.totalFees)} />
                  <MetricCard label="Max drawdown" value={formatPercent(overview.maxDrawdown)} tone="warn" />
                  <MetricCard label="Bot status" value={system.botOnline ? "ONLINE" : "OFFLINE"} tone={system.botOnline ? "good" : "bad"} />
                </section>

                <section className="twoCol">
                  <Panel title="Equity curve">
                    <LineChart points={equity.equityCurve || []} color="#66d9ef" currency />
                  </Panel>
                  <Panel title="Cumulative net PnL">
                    <LineChart points={equity.cumulativeNetPnl || []} color="#7ee787" currency />
                  </Panel>
                  <Panel title="Fees over time">
                    <BarChart items={equity.feesOverTime || []} color="#f2cc60" currency />
                  </Panel>
                  <Panel title="PnL by exit reason">
                    <NamedBars items={equity.pnlByExitReason || []} />
                  </Panel>
                  <Panel title="Early abort value">
                    <BarChart items={equity.earlyAbortValue || []} color="#ff8a65" currency />
                  </Panel>
                  <Panel title="Trades by setup type">
                    <NamedBars items={equity.tradesBySetupType || []} countMode />
                  </Panel>
                </section>
              </>
            ) : null}

            {page === "Відкриті позиції" ? (
              <Panel title="Автооновлення кожні 5 секунд">
                <Table
                  columns={["Symbol", "Side", "Entry", "Current", "Stop", "Take", "RR", "Net PnL", "MFE", "MAE", "Age", "Score", "H1 regime"]}
                  rows={positions.map((item) => [
                    item.symbol,
                    <SideBadge side={item.side} />,
                    formatPrice(item.entryPrice),
                    formatPrice(item.currentPrice),
                    formatPrice(item.stopPrice),
                    formatPrice(item.takePrice),
                    formatNumber(item.rr, 2),
                    <span className={toneByNumber(item.netPnl)}>{formatSignedUsd(item.netPnl)}</span>,
                    formatNumber(item.mfe, 2),
                    formatNumber(item.mae, 2),
                    formatDuration(item.positionAgeMs),
                    formatNumber(item.signalScore, 2),
                    item.h1Regime || "—"
                  ])}
                  emptyText="Відкритих позицій поки немає."
                />
              </Panel>
            ) : null}

            {page === "Кандидати" ? (
              <div className="stack">
                <Panel title="Активні candidates">
                  <Table
                    columns={["Symbol", "Direction", "Score", "Level", "Current", "Age", "Progress", "Flow", "Delta", "Imbalance", "Підтверджено", "Бракує", "RR", "Fees"]}
                    rows={candidates.map((item) => [
                      item.symbol,
                      <SideBadge side={item.direction} />,
                      formatNumber(item.score, 2),
                      formatLevel(item.level),
                      formatPrice(item.currentPrice),
                      formatDuration(item.candidateAgeMs),
                      formatCandidateProgress(item.confirmationProgress),
                      formatNumber(item.flow, 2),
                      formatNumber(item.delta, 2),
                      formatNumber(item.imbalance, 2),
                      joinList(item.reasonsPassed),
                      joinList(item.reasonsMissing),
                      formatNumber(item.expectedRr, 2),
                      formatUsd(item.expectedFees)
                    ])}
                    emptyText="Активних candidates зараз немає."
                  />
                </Panel>
                <Panel title="Останні candidates">
                  <Table
                    columns={["Symbol", "Status", "Direction", "Setup", "Regime", "RR", "Причина/стан"]}
                    rows={recentCandidates.map((item) => [
                      item.symbol,
                      item.status,
                      <SideBadge side={item.direction} />,
                      item.setupType || "—",
                      item.h1Regime || "—",
                      formatNumber(item.expectedRr, 2),
                      joinList(item.reasonsMissing)
                    ])}
                    emptyText="Ще немає історії candidates."
                  />
                </Panel>
              </div>
            ) : null}

            {page === "Угоди" ? (
              <Panel title="Останні paper trades">
                <Table
                  columns={["Symbol", "Side", "Setup", "Entry", "Exit", "Gross", "Fees", "Net", "Exit reason", "MAE", "MFE", "Closed"]}
                  rows={trades.map((item) => [
                    item.symbol,
                    <SideBadge side={item.side} />,
                    item.setupType || "—",
                    formatPrice(item.entryPrice),
                    formatPrice(item.exitPrice),
                    formatSignedUsd(item.grossPnl),
                    formatUsd(item.fees),
                    <span className={toneByNumber(item.netPnl)}>{formatSignedUsd(item.netPnl)}</span>,
                    item.exitReason,
                    formatNumber(item.maeR, 2),
                    formatNumber(item.mfeR, 2),
                    formatDateTime(item.closedTimestamp)
                  ])}
                  emptyText="Угод ще немає."
                />
              </Panel>
            ) : null}

            {page === "Early abort" ? (
              <>
                <section className="cardGrid">
                  <MetricCard label="К-сть abort" value={String(earlyAbortSummary.total ?? 0)} />
                  <MetricCard label="Врятували гроші" value={String(earlyAbortSummary.savedMoneyCount ?? 0)} tone="good" />
                  <MetricCard label="Закрили майбутній TP" value={String(earlyAbortSummary.cutTpCount ?? 0)} tone="warn" />
                  <MetricCard label="Сумарний abort value" value={formatSignedUsd(earlyAbortSummary.totalAbortValue)} tone={toneByNumber(earlyAbortSummary.totalAbortValue)} />
                  <MetricCard label="Середній abort value" value={formatSignedUsd(earlyAbortSummary.averageAbortValue)} tone={toneByNumber(earlyAbortSummary.averageAbortValue)} />
                  <MetricCard label="Actual PnL" value={formatSignedUsd(earlyAbortSummary.actualPnl)} tone={toneByNumber(earlyAbortSummary.actualPnl)} />
                  <MetricCard label="Hypothetical PnL" value={formatSignedUsd(earlyAbortSummary.hypotheticalPnlWithoutAbort)} tone={toneByNumber(earlyAbortSummary.hypotheticalPnlWithoutAbort)} />
                  <MetricCard label="Причини" value={String(Object.keys(earlyAbortSummary.reasonsDistribution || {}).length)} />
                </section>
                <section className="twoCol">
                  <Panel title="Розподіл причин">
                    <NamedBars items={objectEntries(earlyAbortSummary.reasonsDistribution)} countMode />
                  </Panel>
                  <Panel title="Усі early abort">
                    <Table
                      columns={["Symbol", "Actual", "Hypothetical", "Abort value", "MFE", "MAE", "Outcome", "Reasons"]}
                      rows={earlyAborts.map((item) => [
                        item.symbol,
                        formatSignedUsd(item.actualAbortPnl),
                        formatSignedUsd(item.hypotheticalPnlWithoutAbort),
                        <span className={toneByNumber(item.abortValue)}>{formatSignedUsd(item.abortValue)}</span>,
                        formatNumber(item.mfeBeforeAbort, 2),
                        formatNumber(item.maeBeforeAbort, 2),
                        item.outcomeAfterAbort,
                        joinList(item.reasons)
                      ])}
                      emptyText="Early abort ще не було."
                    />
                  </Panel>
                </section>
              </>
            ) : null}

            {page === "Відхилені сигнали" ? (
              <Panel title="Причини відмови">
                <Table
                  columns={["Time", "Symbol", "Direction", "Setup", "Reason", "Score", "RR", "Spread", "Depth", "Turnover", "Regime"]}
                  rows={rejectedSignals.map((item) => [
                    formatDateTime(item.timestamp),
                    item.symbol,
                    <SideBadge side={item.direction} />,
                    item.setupType || "—",
                    item.rejectionReason,
                    formatNumber(item.score, 2),
                    formatNumber(item.rr, 2),
                    formatPercent(item.spreadPct),
                    formatCompactUsd(item.depthUsd),
                    formatCompactUsd(item.turnoverUsd),
                    item.h1Regime || "—"
                  ])}
                  emptyText="Відхилених сигналів ще немає."
                />
              </Panel>
            ) : null}

            {page === "Аналітика" ? (
              <section className="twoCol">
                <Panel title="Ключові метрики">
                  <dl className="definitionList">
                    <MetricLine label="Realized PnL" value={formatSignedUsd(overview.realizedPnl)} />
                    <MetricLine label="Unrealized PnL" value={formatSignedUsd(overview.unrealizedPnl)} />
                    <MetricLine label="Profit factor" value={formatNumber(overview.profitFactor, 2)} />
                    <MetricLine label="Average win" value={formatSignedUsd(overview.averageWin)} />
                    <MetricLine label="Average loss" value={formatSignedUsd(overview.averageLoss)} />
                    <MetricLine label="Expectancy" value={formatSignedUsd(overview.expectancy)} />
                    <MetricLine label="Stop loss count" value={String(overview.stopLossCount ?? 0)} />
                    <MetricLine label="Take profit count" value={String(overview.takeProfitCount ?? 0)} />
                  </dl>
                </Panel>
                <Panel title="Найсвіжіші series">
                  <dl className="definitionList">
                    <MetricLine label="Остання equity point" value={formatUsd(lastPointValue(equity.equityCurve))} />
                    <MetricLine label="Останній cumulative net PnL" value={formatSignedUsd(lastPointValue(equity.cumulativeNetPnl))} />
                    <MetricLine label="Останній fee event" value={formatUsd(lastPointValue(equity.feesOverTime))} />
                    <MetricLine label="К-сть trades by setup" value={String((equity.tradesBySetupType || []).length)} />
                  </dl>
                </Panel>
              </section>
            ) : null}

            {page === "Налаштування" ? (
              <Panel title="Read-only trading configuration">
                <pre className="configBlock">{JSON.stringify(publicConfig, null, 2)}</pre>
              </Panel>
            ) : null}

            {page === "Стан системи" ? (
              <section className="twoCol">
                <Panel title="Системний статус">
                  <div className="systemBanner">PAPER TRADING</div>
                  <dl className="definitionList">
                    <MetricLine label="Bot online" value={system.botOnline ? "ONLINE" : "OFFLINE"} />
                    <MetricLine label="Database connected" value={system.databaseConnected ? "YES" : "NO"} />
                    <MetricLine label="Binance WebSocket" value={system.binanceWebSocket?.status || "—"} />
                    <MetricLine label="Bybit WebSocket" value={system.bybitWebSocket?.status || "—"} />
                    <MetricLine label="Last market tick" value={formatDateTime(system.lastMarketTick)} />
                    <MetricLine label="Last database write" value={formatDateTime(system.lastDatabaseWrite)} />
                    <MetricLine label="API latency" value={state.latencyMs != null ? `${state.latencyMs} мс` : "—"} />
                    <MetricLine label="Uptime" value={formatDuration(system.uptimeMs)} />
                    <MetricLine label="Version" value={system.applicationVersion || "—"} />
                    <MetricLine label="Paper mode" value={system.mode?.paperTrading ? "YES" : "NO"} />
                    <MetricLine label="Live mode" value={system.mode?.liveTrading ? "YES" : "NO"} />
                  </dl>
                </Panel>
                <Panel title="Health payload">
                  <pre className="configBlock">{JSON.stringify(runtime.health || {}, null, 2)}</pre>
                </Panel>
              </section>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}

function EmptyState() {
  return (
    <section className="emptyState">
      <h3>Потрібен read-only token</h3>
      <p>
        Введіть локальний <code>DASHBOARD_READ_TOKEN</code>. Він зберігається тільки в
        <code> sessionStorage</code> поточної сесії браузера й не вшивається в bundle.
      </p>
    </section>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel">
      <div className="panelHeader">
        <h3>{title}</h3>
      </div>
      <div>{children}</div>
    </section>
  );
}

function MetricCard({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <article className={`metricCard ${tone || ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function SideBadge({ side }: { side: string }) {
  return <span className={`sideBadge ${String(side).toLowerCase()}`}>{side}</span>;
}

function Table({
  columns,
  rows,
  emptyText
}: {
  columns: string[];
  rows: ReactNode[][];
  emptyText: string;
}) {
  if (!rows.length) {
    return <p className="muted">{emptyText}</p>;
  }
  return (
    <div className="tableWrap">
      <table>
        <thead>
          <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LineChart({
  points,
  color,
  currency
}: {
  points: Array<{ timestamp: number; value: number }>;
  color: string;
  currency?: boolean;
}) {
  if (!points.length) return <p className="muted">Ще немає точок для графіка.</p>;
  const width = 640;
  const height = 220;
  const values = points.map((item) => Number(item.value || 0));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  const line = points.map((item, index) => {
    const x = (index / Math.max(points.length - 1, 1)) * width;
    const y = height - ((item.value - min) / range) * (height - 10) - 5;
    return `${index === 0 ? "M" : "L"}${x},${y}`;
  }).join(" ");
  return (
    <div className="chartBlock">
      <svg viewBox={`0 0 ${width} ${height}`} className="lineChart" aria-hidden="true">
        <path d={line} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="chartMeta">
        <span>{currency ? formatUsd(min) : formatNumber(min, 2)}</span>
        <span>{currency ? formatUsd(max) : formatNumber(max, 2)}</span>
      </div>
    </div>
  );
}

function BarChart({
  items,
  color,
  currency
}: {
  items: Array<{ timestamp: number; value: number }>;
  color: string;
  currency?: boolean;
}) {
  if (!items.length) return <p className="muted">Ще немає даних.</p>;
  const max = Math.max(...items.map((item) => Math.abs(Number(item.value || 0))), 1);
  return (
    <div className="barList">
      {items.slice(-16).map((item) => (
        <div key={`${item.timestamp}-${item.value}`} className="barRow">
          <span className="mono">{formatDateTime(item.timestamp, true)}</span>
          <div className="barTrack">
            <div className="barFill" style={{ width: `${(Math.abs(item.value) / max) * 100}%`, background: color }} />
          </div>
          <strong>{currency ? formatSignedUsd(item.value) : formatNumber(item.value, 2)}</strong>
        </div>
      ))}
    </div>
  );
}

function NamedBars({
  items,
  countMode
}: {
  items: Array<{ name: string; value: number }>;
  countMode?: boolean;
}) {
  if (!items.length) return <p className="muted">Ще немає даних.</p>;
  const max = Math.max(...items.map((item) => Math.abs(Number(item.value || 0))), 1);
  return (
    <div className="barList">
      {items.map((item) => (
        <div key={item.name} className="barRow">
          <span>{item.name}</span>
          <div className="barTrack">
            <div className="barFill" style={{ width: `${(Math.abs(item.value) / max) * 100}%` }} />
          </div>
          <strong>{countMode ? formatNumber(item.value, 0) : formatSignedUsd(item.value)}</strong>
        </div>
      ))}
    </div>
  );
}

function MetricLine({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

function objectEntries(input: Record<string, number> = {}) {
  return Object.entries(input).map(([name, value]) => ({ name, value }));
}

function lastPointValue(items: Array<{ value: number }> = []) {
  return items.length ? items[items.length - 1].value : null;
}

function toneByNumber(value: number) {
  if ((value || 0) > 0) return "good";
  if ((value || 0) < 0) return "bad";
  return "";
}

function formatUsd(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

function formatCompactUsd(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("uk-UA", {
    notation: "compact",
    maximumFractionDigits: 2
  }).format(value);
}

function formatSignedUsd(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";
  const formatted = formatUsd(Math.abs(value));
  return value > 0 ? `+${formatted}` : value < 0 ? `-${formatted}` : formatted;
}

function formatPercent(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";
  return `${(value * 100).toFixed(2)}%`;
}

function formatPrice(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("uk-UA", {
    minimumFractionDigits: value >= 1000 ? 2 : 4,
    maximumFractionDigits: value >= 1000 ? 2 : 6
  }).format(value);
}

function formatNumber(value: number | null | undefined, digits: number) {
  if (value == null || Number.isNaN(value)) return "—";
  return Number(value).toFixed(digits);
}

function formatDateTime(value: number | null | undefined, short = false) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("uk-UA", {
    month: short ? "2-digit" : "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: short ? undefined : "2-digit"
  }).format(value);
}

function formatDuration(value: number | null | undefined) {
  if (!value) return "—";
  const totalSeconds = Math.floor(value / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}г ${minutes}хв`;
  if (minutes > 0) return `${minutes}хв ${seconds}с`;
  return `${seconds}с`;
}

function joinList(items: string[] = []) {
  return items.length ? items.join(", ") : "—";
}

function formatLevel(level: { price?: number; type?: string } | null | undefined) {
  if (!level?.price) return "—";
  return `${formatPrice(level.price)} ${level.type ? `(${level.type})` : ""}`.trim();
}

function formatCandidateProgress(progress: { directionalShare?: number; requiredDirectionalShare?: number; validSamples?: number; totalSamples?: number } | null | undefined) {
  if (!progress) return "—";
  return `${formatPercent(progress.directionalShare)} / ${formatPercent(progress.requiredDirectionalShare)} · ${progress.validSamples ?? 0}/${progress.totalSamples ?? 0}`;
}
