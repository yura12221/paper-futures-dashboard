export type PageId =
  | "overview"
  | "market"
  | "positions"
  | "candidates"
  | "trades"
  | "early-abort"
  | "rejected"
  | "analytics"
  | "system";

export type Side = "long" | "short";
export type MarketLayer = "entries" | "exits" | "supportResistance" | "liquidity" | "walls" | "candidates" | "rejected" | "volume";

export type RuntimePayload = {
  health: HealthPayload;
  overview: OverviewPayload;
  positions: PositionItem[];
  trades: TradesResponse;
  candidates: CandidatesResponse;
  rejectedSignals: RejectedSignalsResponse;
  earlyAborts: EarlyAbortsResponse;
  equity: EquityAnalyticsPayload;
  publicConfig: PublicConfigPayload;
  system: SystemStatusPayload;
  marketSummary: MarketListResponse;
  analyticsSummary: AnalyticsSummaryPayload;
  updatedAt: number;
};

export type HealthPayload = {
  status: string;
  paperTrading: boolean;
  liveTrading: boolean;
  botRunning: boolean;
  databaseConnected: boolean;
  lastMarketUpdate: number | null;
  serverTime: number | null;
  version: string | null;
};

export type OverviewPayload = {
  paperBalance: number;
  equity: number;
  realizedPnl: number;
  unrealizedPnl: number;
  netPnl: number;
  grossPnl: number;
  totalFees: number;
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  profitFactor: number | null;
  averageWin: number;
  averageLoss: number;
  expectancy: number;
  maxDrawdown: number | null;
  openPositionsCount: number;
  candidatesCount: number;
  earlyAbortCount: number;
  stopLossCount: number;
  takeProfitCount: number;
  botUptimeMs: number;
  lastUpdateTimestamp: number;
  pnlToday: number;
  lastTradeNetPnl: number | null;
  lastTradeTimestamp: number | null;
};

export type PositionItem = {
  id: string;
  signalId: string;
  symbol: string;
  side: Side;
  mode: string;
  setupType: string | null;
  entryPrice: number;
  currentPrice: number;
  stopPrice: number;
  takePrice: number;
  rr: number | null;
  positionNotional: number;
  riskUsd: number;
  grossPnl: number;
  estimatedFees: number;
  netPnl: number;
  mfe: number;
  mae: number;
  openedTimestamp: number | null;
  positionAgeMs: number;
  signalScore: number | null;
  h1Regime: string | null;
  entryReason: string | null;
};

export type TradesResponse = {
  items: TradeListItem[];
  total: number;
  limit: number;
  offset: number;
  mode: string;
};

export type TradeListItem = {
  id: string;
  signalId: string;
  symbol: string;
  side: Side;
  mode: string;
  setupType: string | null;
  entryPrice: number;
  exitPrice: number;
  stopPrice: number;
  takePrice: number;
  rr: number | null;
  positionNotional: number;
  grossPnl: number;
  netPnl: number;
  fees: number;
  slippage: number;
  openedTimestamp: number | null;
  closedTimestamp: number | null;
  exitReason: string | null;
  entryReason: string | null;
  maeR: number;
  mfeR: number;
  timeToMfeMs: number;
  timeToExitMs: number;
  h1Regime: string | null;
  score: number | null;
};

export type CandidateStage = {
  name: string;
  passed: boolean;
};

export type CandidateItem = {
  id: string;
  symbol: string;
  timestamp: number | null;
  direction: Side;
  score: number | null;
  level: PriceLevel | null;
  currentPrice: number | null;
  candidateAgeMs: number | null;
  confirmationProgress: CandidateProgress | null;
  flow: number | null;
  delta: number | null;
  imbalance: number | null;
  spreadPct: number | null;
  reasonsPassed: string[];
  reasonsMissing: string[];
  expectedRr: number | null;
  expectedFees: number | null;
  setupType: string | null;
  h1Regime: string | null;
  mode: string;
  status: string;
  blockedReason: string | null;
  stages: CandidateStage[];
};

export type CandidateProgress = {
  directionalShare?: number | null;
  requiredDirectionalShare?: number | null;
  validSamples?: number | null;
  totalSamples?: number | null;
};

export type CandidatesResponse = {
  active: CandidateItem[];
  recent: CandidateItem[];
};

export type RejectedSignalItem = {
  id: string;
  symbol: string;
  timestamp: number;
  direction: Side;
  setupType: string | null;
  rejectionReason: string;
  rawRejectionReason: string | null;
  score: number | null;
  rr: number | null;
  expectedFees: number | null;
  spreadPct: number | null;
  depthUsd: number | null;
  turnoverUsd: number | null;
  feeRatio: number | null;
  cooldown: boolean;
  h1Regime: string | null;
};

export type RejectedSignalsResponse = {
  items: RejectedSignalItem[];
};

export type EarlyAbortItem = {
  id: string;
  symbol: string;
  side: Side;
  mode: string;
  timestamp: number | null;
  entryPrice: number;
  abortPrice: number;
  actualAbortPnl: number;
  hypotheticalPnlWithoutAbort: number;
  abortValue: number;
  reasons: string[];
  mfeBeforeAbort: number;
  maeBeforeAbort: number;
  outcomeAfterAbort: string;
  wouldHitTp: boolean;
  wouldHitSl: boolean;
  neither: boolean;
  setupType: string | null;
};

export type NamedValue = {
  name: string;
  value: number;
};

export type PointValue = {
  timestamp: number;
  value: number;
};

export type EarlyAbortsResponse = {
  items: EarlyAbortItem[];
  summary: {
    total: number;
    savedMoneyCount: number;
    cutTpCount: number;
    neutralCount: number;
    totalAbortValue: number;
    averageAbortValue: number;
    actualPnl: number;
    hypotheticalPnlWithoutAbort: number;
    reasonsDistribution: Record<string, number>;
    bySymbol: NamedValue[];
    bySetupType: NamedValue[];
    byMaeBucket: NamedValue[];
  };
};

export type EquityAnalyticsPayload = {
  equityCurve: PointValue[];
  cumulativeNetPnl: PointValue[];
  dailyPnl: NamedValue[];
  feesOverTime: PointValue[];
  pnlByExitReason: NamedValue[];
  earlyAbortValue: PointValue[];
  tradesBySetupType: NamedValue[];
  summary: {
    maxDrawdown: number | null;
    finalEquity: number;
    totalPoints: number;
  };
};

export type PublicConfigPayload = {
  turnoverThresholdUsd: number;
  shadowTurnoverThresholdUsd: number;
  riskPerTradeUsd: number;
  minimumStopPercent: number;
  minimumTakePercent: number;
  minimumRr: number;
  scoreThreshold: number;
  maximumPositions: number;
  maxPositionsPerSymbol: number;
  candidateDurationSeconds: {
    min: number;
    max: number;
    confirmationWindow: number;
    requiredDirectionalShare: number;
  };
  earlyAbortSettings: {
    gracePeriodSeconds: number;
    windowSeconds: number;
    adverseShare: number;
    flowThreshold: number;
  };
  cooldownSettings: {
    normalTradeMinutes: number;
    stopLossMinutes: number;
    structuralEarlyAbortMinutes: number;
    nonStructuralAbortMinutes: number;
  };
  feeAssumptions: {
    takerEntry: number;
    takerExit: number;
    slippageReserve: number;
  };
};

export type SystemStatusPayload = {
  botOnline: boolean;
  databaseConnected: boolean;
  telemetryApi: {
    status: string;
  };
  bybitRest: {
    status: string;
  };
  bybitWebSocket: {
    status: string;
    connected: boolean;
    lastEventAt: number | null;
  };
  binanceRest: {
    status: string;
  };
  binanceWebSocket: {
    status: string;
    connected: boolean;
    lastEventAt: number | null;
  };
  symbolsLoaded: number;
  historyLoaded: number;
  tickersUpdated: number;
  lastMarketTick: number | null;
  lastDatabaseWrite: number | null;
  uptimeMs: number;
  applicationVersion: string | null;
  mode: {
    paperTrading: boolean;
    liveTrading: boolean;
  };
};

export type MarketListItem = {
  symbol: string;
  price: number | null;
  turnoverUsd: number;
  changePct: number;
  score: number | null;
  status: string;
  side: Side | null;
  h1Regime: string | null;
  spreadPct: number;
  depthUsd: number;
  flowScore: number;
  hasPosition: boolean;
  hasCandidate: boolean;
  isShadow: boolean;
};

export type MarketListResponse = {
  items: MarketListItem[];
  total: number;
  updatedAt: number | null;
};

export type PriceLevel = {
  price: number;
  type: string;
  touches?: number;
};

export type MarketZone = {
  id: string;
  side: string;
  low: number;
  high: number;
  price: number;
  notional: number;
  quality: number;
  levels: number;
};

export type MarketWall = {
  id: string;
  side: string;
  price: number;
  qty: number;
  notional: number;
  quality: number;
  ageMinutes: number;
  replenishmentCount: number;
  cancelCount: number;
  executedVolumeUsd: number;
  reactionCount: number;
  qualityBreakdown: Record<string, number> | null;
};

export type MarketDetailResponse = {
  symbol: string;
  price: number | null;
  turnoverUsd: number;
  spreadPct: number;
  depthUsd: number;
  flow: FlowSnapshot;
  trend: Record<string, unknown> | null;
  regime: Record<string, unknown> | string | null;
  signal: Record<string, unknown> | null;
  analysis: Record<string, unknown> | null;
  supportResistance: PriceLevel[];
  liquidityZones: MarketZone[];
  walls: MarketWall[];
  volumeProfile: Array<Record<string, unknown>>;
  markers: MarketMarkersResponse;
  updatedAt: number;
};

export type CandlePoint = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type MarketCandlesResponse = {
  symbol: string;
  interval: string;
  source: string;
  candles: CandlePoint[];
};

export type MarketMarkerItem = {
  id: string;
  time: number | null;
  price: number | null;
  type: string;
  label: string;
  side: Side | null;
  linkedSignalId: string | null;
  linkedTradeId: string | null;
};

export type MarketMarkersResponse = {
  symbol: string;
  entries: MarketMarkerItem[];
  exits: MarketMarkerItem[];
  candidates: MarketMarkerItem[];
  supportResistance: PriceLevel[];
  liquidity: MarketZone[];
  walls: MarketWall[];
};

export type FlowSnapshot = {
  imbalance: number;
  tradeDelta: number;
  flowScore: number;
  aggressiveBias: number;
  buyTradeNotional?: number;
  sellTradeNotional?: number;
} | null;

export type SignalDetailResponse = {
  id: string;
  tradeId: string | null;
  kind: string;
  status: string;
  symbol: string;
  timestamp: number | null;
  side: Side;
  mode: string;
  entryPrice: number | null;
  currentPrice: number | null;
  stopPrice: number | null;
  targetPrice: number | null;
  rr: number | null;
  score: number | null;
  setupType: string | null;
  h1Regime: string | null;
  turnoverUsd: number | null;
  spreadPct: number | null;
  depthUsd: number | null;
  expectedFeeUsd: number | null;
  riskUsd: number | null;
  positionNotionalUsd: number | null;
  reasons: string[];
  missingReasons: string[];
  confirmations: Record<string, unknown> | null;
  flow: FlowSnapshot;
  delta: number;
  imbalance: number;
  volumeSpike: boolean;
  wallQuality: number | null;
  supportResistanceLevel: PriceLevel | null;
  targetLevel: PriceLevel | null;
  math: {
    entry: number;
    stop: number;
    target: number;
    stopPercent: number;
    takePercent: number;
    rr: number | null;
    riskUsd: number;
    notionalUsd: number;
    feesUsd: number;
    expectedNetRewardUsd: number;
    volumeSpike: boolean;
  } | null;
  explanation: string;
  exit: TradeExitDetail | null;
};

export type TradeExitDetail = {
  exitPrice: number;
  exitReason: string | null;
  grossPnl: number;
  fees: number;
  netPnl: number;
  mfeR: number;
  maeR: number;
  durationMs: number;
  earlyAbortReasons: string[];
  hypotheticalWithoutAbortPnl: number;
  abortValue: number;
};

export type TradeDetailResponse = {
  id: string;
  signalId: string;
  symbol: string;
  side: Side;
  mode: string;
  setupType: string | null;
  entryPrice: number;
  exitPrice: number;
  stopPrice: number;
  takePrice: number;
  rr: number | null;
  grossPnl: number;
  fees: number;
  netPnl: number;
  slippage: number;
  openedTimestamp: number | null;
  closedTimestamp: number | null;
  durationMs: number;
  score: number | null;
  h1Regime: string | null;
  entryReason: string | null;
  exitReason: string | null;
  entryReasons: string[];
  exitReasons: string[];
  explanations: string[];
  flow: FlowSnapshot;
  delta: number;
  imbalance: number;
  volumeSpike: boolean;
  wallQuality: number;
  supportResistanceLevel: PriceLevel | null;
  targetLevel: PriceLevel | null;
  mfeR: number;
  maeR: number;
  actualAbortPnl: number;
  hypotheticalWithoutAbortPnl: number;
  abortValue: number;
  outcomeAfterAbort: string | null;
  marketContext: {
    price: number | null;
    turnoverUsd: number;
    spreadPct: number;
    depthUsd: number;
    regime: Record<string, unknown> | string | null;
    supportResistance: PriceLevel[];
    liquidityZones: MarketZone[];
    walls: MarketWall[];
  } | null;
  timeline: Array<{ label: string; timestamp: number | null; price: number | null }>;
};

export type AnalyticsSummaryPayload = {
  feesAsPercentageGrossPnl: number;
  averageMfe: number;
  averageMae: number;
  mfeCaptureRatio: number;
  averageHoldingTimeMs: number;
  pnlPer100Candidates: number;
  shadowVsMainUniverse: {
    paperTrades: number;
    shadowTrades: number;
    paperNetPnl: number;
    shadowNetPnl: number;
  };
};

export type AnalyticsResponse = {
  summary: AnalyticsSummaryPayload;
  pnlBySymbol: NamedValue[];
  pnlBySetupType: NamedValue[];
  pnlByExitReason: NamedValue[];
  pnlByH1Regime: NamedValue[];
  winRateByScoreBucket: NamedValue[];
  expectancyByScoreBucket: NamedValue[];
  winRateByHour: NamedValue[];
  pnlByWeekday: NamedValue[];
  abortValueBySetupType: NamedValue[];
  abortValueByMaeBucket: NamedValue[];
  abortValueBySymbol: NamedValue[];
};
