import { Badge } from "./Badge";

export function KpiCard({
  label,
  value,
  delta,
  tooltip,
  tone = "neutral"
}: {
  label: string;
  value: string;
  delta?: string;
  tooltip: string;
  tone?: "neutral" | "positive" | "negative" | "warning" | "info";
}) {
  return (
    <article className={`kpiCard kpi-${tone}`} title={tooltip} tabIndex={0}>
      <div className="kpiHeader">
        <span>{label}</span>
        {delta ? <Badge tone={tone}>{delta}</Badge> : null}
      </div>
      <strong>{value}</strong>
      <p>{tooltip}</p>
    </article>
  );
}
