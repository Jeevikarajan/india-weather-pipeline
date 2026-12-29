import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatHour, formatNumber } from "../lib/format.js";
import { grid, margin, xAxis, yAxis } from "../lib/chartStyle.jsx";
import { ChartTooltip, Panel } from "./chartParts.jsx";

export default function HourChart({ hours, error, loading, days }) {
  const measured = (hours ?? []).filter((h) => h.avg_pm2_5 != null);
  const subtitle = `Average PM2.5 by hour of day over ${days} days, µg/m³`;

  if (!measured.length) {
    return (
      <Panel title="Air through the day" subtitle={subtitle}>
        <p className="empty">{error ? "Couldn't load this chart." : "No readings to show."}</p>
      </Panel>
    );
  }

  const cleanest = measured.reduce((a, b) => (b.avg_pm2_5 < a.avg_pm2_5 ? b : a));

  return (
    <Panel
      className={loading ? "refreshing" : ""}
      title={`Cleanest around ${formatHour(cleanest.hour)}`}
      subtitle={subtitle}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={hours} margin={margin}>
          <CartesianGrid {...grid} />
          <XAxis {...xAxis} dataKey="hour" ticks={[0, 6, 12, 18]} tickFormatter={formatHour} />
          <YAxis {...yAxis} />
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: "var(--hover)" }}
            content={
              <ChartTooltip
                title={(point) => formatHour(point.hour)}
                rows={(point) => [
                  { label: "µg/m³ on average", value: formatNumber(point.avg_pm2_5) },
                ]}
              />
            }
          />
          <Bar
            dataKey="avg_pm2_5"
            fill="var(--pm)"
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </Panel>
  );
}
