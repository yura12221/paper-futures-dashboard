import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import type { ValueType } from "recharts/types/component/DefaultTooltipContent";
import type { NamedValue, PointValue } from "../../types/telemetry";
import { formatCurrency, formatDateTime, formatSignedCurrency } from "../../lib/formatters";
import { EmptyState } from "../common/EmptyState";

export function TrendChart({
  data,
  color,
  currency = false,
  height = 260
}: {
  data: PointValue[];
  color: string;
  currency?: boolean;
  height?: number;
}) {
  if (!data.length) {
    return <EmptyState title="Немає серії" description="Telemetry ще не накопичила достатньо точок для цього графіка." />;
  }
  const points = data.map((item) => ({
    ...item,
    label: formatDateTime(item.timestamp, true)
  }));
  return (
    <div className="chartBox" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points}>
          <CartesianGrid stroke="rgba(118,141,163,0.10)" />
          <XAxis dataKey="label" hide />
          <YAxis hide />
          <Tooltip
            formatter={(value: ValueType | undefined) => {
              const numeric = Number(Array.isArray(value) ? value[0] : (value ?? 0));
              return currency ? formatCurrency(numeric) : numeric.toFixed(2);
            }}
            labelFormatter={(_, payload) => formatDateTime(payload?.[0]?.payload?.timestamp)}
          />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributionBars({
  data,
  currency = false,
  height = 280
}: {
  data: NamedValue[];
  currency?: boolean;
  height?: number;
}) {
  if (!data.length) {
    return <EmptyState title="Немає розподілу" description="У поточному циклі поки немає даних для побудови розподілу." />;
  }
  return (
    <div className="chartBox" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid stroke="rgba(118,141,163,0.10)" />
          <XAxis dataKey="name" tick={{ fill: "#9bb1c7", fontSize: 12 }} />
          <YAxis tick={{ fill: "#9bb1c7", fontSize: 12 }} />
          <Tooltip
            formatter={(value: ValueType | undefined) => {
              const numeric = Number(Array.isArray(value) ? value[0] : (value ?? 0));
              return currency ? formatSignedCurrency(numeric) : numeric.toFixed(2);
            }}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={`${entry.name}-${index}`} fill={entry.value >= 0 ? "#2cb67d" : "#ef5350"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonChart({
  data,
  firstKey,
  secondKey,
  firstColor,
  secondColor,
  height = 280
}: {
  data: Array<Record<string, number | string>>;
  firstKey: string;
  secondKey: string;
  firstColor: string;
  secondColor: string;
  height?: number;
}) {
  if (!data.length) {
    return <EmptyState title="Немає порівняння" description="Недостатньо даних для побудови comparative chart." />;
  }
  return (
    <div className="chartBox" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid stroke="rgba(118,141,163,0.10)" />
          <XAxis dataKey="name" tick={{ fill: "#9bb1c7", fontSize: 12 }} />
          <YAxis tick={{ fill: "#9bb1c7", fontSize: 12 }} />
          <Tooltip
            formatter={(value: ValueType | undefined) =>
              formatSignedCurrency(Number(Array.isArray(value) ? value[0] : (value ?? 0)))
            }
          />
          <Legend />
          <Bar dataKey={firstKey} fill={firstColor} radius={[6, 6, 0, 0]} />
          <Bar dataKey={secondKey} fill={secondColor} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
