"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type WeightEntry = {
  id: string;
  weight: string;
  date: string;
};

export function WeightChart({
  entries,
  goalWeight,
}: {
  entries: WeightEntry[];
  goalWeight?: number | null;
}) {
  const data = [...entries].reverse().map((e) => ({
    date: e.date,
    weight: Number(e.weight),
  }));

  if (data.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No weight entries yet. Log your first one above.
      </p>
    );
  }

  const weights = data.map((d) => d.weight);
  if (goalWeight) weights.push(goalWeight);
  const min = Math.floor(Math.min(...weights) - 2);
  const max = Math.ceil(Math.max(...weights) + 2);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 12 }}
          tickFormatter={(val) => {
            const d = new Date(val + "T00:00:00");
            return `${d.getMonth() + 1}/${d.getDate()}`;
          }}
        />
        <YAxis domain={[min, max]} tick={{ fontSize: 12 }} />
        <Tooltip
          labelFormatter={(val) => val}
          formatter={(val) => [`${val} lbs`, "Weight"]}
        />
        {goalWeight && (
          <ReferenceLine
            y={goalWeight}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            label={{
              value: `Goal: ${goalWeight}`,
              position: "insideTopRight",
              fontSize: 11,
              fill: "var(--muted-foreground)",
            }}
          />
        )}
        <Line
          type="monotone"
          dataKey="weight"
          stroke="var(--primary)"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
