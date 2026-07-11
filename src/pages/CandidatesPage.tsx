import { Badge } from "../components/common/Badge";
import { EmptyState } from "../components/common/EmptyState";
import { formatCurrency, formatDuration, formatNumber, formatPrice, joinReasons } from "../lib/formatters";
import type { CandidateItem } from "../types/telemetry";

const stageOrder = ["Structure", "Volume", "Flow", "Delta", "Liquidity", "RR / fees", "Persistence"];

export function CandidatesPage({
  rows,
  onSelectSignal
}: {
  rows: CandidateItem[];
  onSelectSignal: (signalId: string) => void;
}) {
  if (!rows.length) {
    return (
      <EmptyState
        title="Активних кандидатів немає"
        description="Останнє сканування відбулося щойно. Коли бот знайде валідну структуру, candidate з'явиться тут з етапами підтвердження."
      />
    );
  }

  return (
    <div className="candidateGrid">
      {rows.map((row) => (
        <article key={row.id} className="candidateCard" onClick={() => onSelectSignal(row.id)} onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelectSignal(row.id);
          }
        }} tabIndex={0}>
          <header className="candidateHeader">
            <div>
              <h3>{row.symbol}</h3>
              <p>{row.setupType || "candidate"}</p>
            </div>
            <div className="candidateHeaderMeta">
              <Badge tone={row.direction === "long" ? "positive" : "negative"}>{row.direction === "long" ? "LONG" : "SHORT"}</Badge>
              <Badge tone={row.blockedReason ? "warning" : "info"}>{row.blockedReason ? "Очікує" : "Активний"}</Badge>
            </div>
          </header>

          <div className="candidateStats">
            <CandidateStat label="Score" value={formatNumber(row.score, 2)} />
            <CandidateStat label="Current" value={formatPrice(row.currentPrice)} />
            <CandidateStat label="Level" value={row.level ? `${formatPrice(row.level.price)} (${row.level.type})` : "—"} />
            <CandidateStat label="Expected RR" value={formatNumber(row.expectedRr, 2)} />
            <CandidateStat label="Fees" value={formatCurrency(row.expectedFees)} />
            <CandidateStat label="Age" value={formatDuration(row.candidateAgeMs || 0)} />
          </div>

          <div className="candidateStages">
            {stageOrder.map((name) => {
              const stage = row.stages.find((item) => item.name.toLowerCase() === name.toLowerCase()) || row.stages.find((item) => item.name.includes(name));
              const tone = stage?.passed ? "positive" : row.blockedReason ? "warning" : "neutral";
              const label = stage?.passed ? "confirmed" : row.blockedReason?.toLowerCase().includes(name.toLowerCase()) ? "failed" : "waiting";
              return (
                <div key={name} className={`candidateStage tone-${tone}`}>
                  <span>{name}</span>
                  <strong>{label}</strong>
                </div>
              );
            })}
          </div>

          <div className="candidateNarrative">
            <p>{buildCandidateNarrative(row)}</p>
            <div className="candidateRaw">
              <span>Flow {formatNumber(row.flow, 2)}</span>
              <span>Delta {formatNumber(row.delta, 2)}</span>
              <span>Imbalance {formatNumber(row.imbalance, 2)}</span>
            </div>
          </div>

          <footer className="candidateFooter">
            <div>
              <span>Підтверджено</span>
              <strong>{joinReasons(row.reasonsPassed)}</strong>
            </div>
            <div>
              <span>Бракує</span>
              <strong>{row.blockedReason || joinReasons(row.reasonsMissing)}</strong>
            </div>
          </footer>
        </article>
      ))}
    </div>
  );
}

function CandidateStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="candidateStat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function buildCandidateNarrative(row: CandidateItem): string {
  if (row.blockedReason) return row.blockedReason;
  if (row.status === "active") return "Кандидат тримає структуру. Потрібно ще трохи стабільності у flow та persistence перед входом.";
  if (row.reasonsMissing.length) return joinReasons(row.reasonsMissing);
  return "Кандидат проходить фінальну перевірку перед відкриттям позиції.";
}
