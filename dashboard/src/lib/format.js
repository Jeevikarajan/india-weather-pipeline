const DAY_MS = 24 * 60 * 60 * 1000;

const shortDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", timeZone: "UTC",
});
const longDate = new Intl.DateTimeFormat("en-IN", {
  weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
});

// Dates arrive as "2026-12-21". Treat them as UTC so they never shift by a day.
export const formatDate = (iso) => shortDate.format(new Date(iso));
export const formatLongDate = (iso) => longDate.format(new Date(iso));

export function formatHour(hour) {
  return `${hour % 12 || 12} ${hour < 12 ? "am" : "pm"}`;
}

export function formatNumber(value, digits = 0) {
  return value == null ? "–" : Number(value).toFixed(digits);
}

// Every date from first to last, so that a missing day shows as a gap.
export function dateRange(first, last) {
  const dates = [];
  for (let t = Date.parse(first); t <= Date.parse(last); t += DAY_MS) {
    dates.push(new Date(t).toISOString().slice(0, 10));
  }
  return dates;
}
