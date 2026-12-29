import {
  Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatLongDate, formatNumber } from "../lib/format.js";
import { dateAxis, grid, lonelyDot, margin, yAxis } from "../lib/chartStyle.jsx";
import { ChartTooltip, Panel } from "./chartParts.jsx";

const COLOR = "var(--temp)";

export default function TemperatureChart({ series }) {
  const measured = series.filter((day) => day.max_temp_c != null);
  const low = Math.min(...measured.map((day) => day.min_temp_c));
  const high = Math.max(...measured.map((day) => day.max_temp_c));

  return (
    <Panel
      title={
        measured.length
          ? `Between ${formatNumber(low)}° and ${formatNumber(high)}°C`
          : "Temperature"
      }
      subtitle="Temperature each day, °C"
      legend={[
        { label: "Average", color: COLOR, shape: "line" },
        { label: "Low to high", color: "var(--temp-wash)", shape: "bar" },
      ]}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={series} margin={margin}>
          <CartesianGrid {...grid} />
          <XAxis {...dateAxis} />
          <YAxis {...yAxis} domain={["auto", "auto"]} />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: "var(--text-2)", strokeWidth: 1 }}
            content={
              <ChartTooltip
                title={(day) => formatLongDate(day.local_date)}
                rows={(day) => [
                  { label: "high", value: `${formatNumber(day.max_temp_c, 1)}°` },
                  { label: "average", value: `${formatNumber(day.avg_temp_c, 1)}°`, color: COLOR },
                  { label: "low", value: `${formatNumber(day.min_temp_c, 1)}°` },
                ]}
              />
            }
          />
          <Area
            dataKey={(day) => (day.max_temp_c == null ? null : [day.min_temp_c, day.max_temp_c])}
            fill="var(--temp-wash)"
            fillOpacity={1}
            stroke="none"
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="avg_temp_c"
            stroke={COLOR}
            strokeWidth={2}
            dot={lonelyDot(series, "avg_temp_c", COLOR)}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Panel>
  );
}
