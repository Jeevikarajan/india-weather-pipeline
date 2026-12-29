// Settings shared by the three charts.
import { formatDate } from "./format.js";

export const margin = { top: 12, right: 8, bottom: 0, left: 0 };
export const grid = { stroke: "var(--line)", vertical: false };
export const xAxis = {
  tickLine: false,
  axisLine: { stroke: "var(--line)" },
  tick: { fill: "var(--text-2)", fontSize: 13 },
  minTickGap: 28,
};
export const yAxis = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--text-2)", fontSize: 13 },
  width: 36,
};
export const dateAxis = { ...xAxis, dataKey: "local_date", tickFormatter: formatDate };

// A line needs two neighbouring points. Draw a dot for a day that stands
// alone between gaps, otherwise it would be invisible.
export function lonelyDot(series, key, color) {
  return function Dot({ cx, cy, index }) {
    const has = (i) => series[i]?.[key] != null;
    if (!has(index) || has(index - 1) || has(index + 1)) return <g key={index} />;
    return <circle key={index} cx={cx} cy={cy} r={4} fill={color} stroke="none" />;
  };
}
