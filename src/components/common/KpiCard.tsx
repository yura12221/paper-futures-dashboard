import { Badge } from "./Badge";

export function KpiCard({
  label,
  value,
  delta,
  tooltip,
  tone = "neutral",
  variant = "primary"
}: {
  label: string;
  value: string;
  delta?: string;
  tooltip: string;
  tone?: "neutral" | "positive" | "negative" | "warning" | "info";
  variant?: "primary" | "secondary";
}) {
  return (
    <article
      className={`kpiCard kpi-${tone} kpi-${variant}`}
      title={tooltip}
      aria-label={`${label}: ${tooltip}`}
      tabIndex={0}
    >
      <div className="kpiHeader">
        <span className="kpiLabel">{label}</span>
        {delta ? <Badge tone={tone}>{delta}</Badge> : null}
      </div>
      <strong>{value}</strong>
      <p>{tooltip}</p>
    </article>
  );
}
