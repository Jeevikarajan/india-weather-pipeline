import {
  Bar, CartesianGrid, ComposedChart, Line, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { DAILY_LIMIT } from "../lib/air.js";
import { formatLongDate, formatNumber } from "../lib/format.js";
import { dateAxis, grid, lonelyDot, margin, yAxis } from "../lib/chartStyle.jsx";
import { ChartTooltip, Panel } from "./chartParts.jsx";

const BAR = "var(--pm)";
const LINE = "var(--text)";

export default function PollutionChart({ series }) {
  const measured = series.filter((day) => day.avg_pm2_5 != null);
  const over = measured.filter((day) => day.avg_pm2_5 > DAILY_LIMIT).length;

  // Always leave room for the limit line, and end the axis on a round number.
  const highest = Math.max(DAILY_LIMIT, ...measured.map((day) => day.avg_pm2_5));
  const step = [20, 50, 100, 200].find((size) => highest / size <= 5) ?? 500;
  const top = Math.ceil(highest / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);

  return (
    <Panel
      className="wide"
      title={
        over
          ? `Over the daily limit on ${over} of ${measured.length} days`
          : `Within the daily limit on all ${measured.length} days`
      }
      subtitle="Average PM2.5 each day, µg/m³"
      legend={[
        { label: "Daily average", color: BAR, shape: "bar" },
        { label: "7-day average", color: LINE, shape: "line" },
        { label: `India's daily limit (${DAILY_LIMIT})`, color: "var(--text-2)", shape: "dash" },
      ]}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={series} margin={margin}>
          <CartesianGrid {...grid} />
          <XAxis {...dateAxis} />
          <YAxis {...yAxis} domain={[0, top]} ticks={ticks} />
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: "var(--hover)" }}
            content={
              <ChartTooltip
                title={(day) => formatLongDate(day.local_date)}
                rows={(day) => [
                  { label: "daily average", value: formatNumber(day.avg_pm2_5), color: BAR },
                  { label: "7-day average", value: formatNumber(day.pm2_5_7d_avg), color: LINE },
                  { label: "daily limit", value: DAILY_LIMIT, color: "var(--text-2)" },
                ]}
              />
            }
          />
          <Bar
            dataKey="avg_pm2_5"
            fill={BAR}
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
          <ReferenceLine y={DAILY_LIMIT} stroke="var(--text-2)" strokeWidth={1.5} strokeDasharray="6 4" />
          <Line
            dataKey="pm2_5_7d_avg"
            stroke={LINE}
            strokeWidth={2}
            dot={lonelyDot(series, "pm2_5_7d_avg", LINE)}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Panel>
  );
}
