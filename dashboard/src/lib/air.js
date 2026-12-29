// India's 24-hour limit for PM2.5, in micrograms per cubic metre.
export const DAILY_LIMIT = 60;

// PM2.5 bands from India's national Air Quality Index.
export const BANDS = [
  { max: 30, label: "Good" },
  { max: 60, label: "Satisfactory" },
  { max: 90, label: "Moderate" },
  { max: 120, label: "Poor" },
  { max: 250, label: "Very poor" },
  { max: Infinity, label: "Severe" },
];

export function bandIndex(pm25) {
  return pm25 == null ? null : BANDS.findIndex((band) => pm25 <= band.max);
}

export function compareWithLimit(pm25) {
  if (pm25 == null) return "No air quality reading for this day";
  const ratio = pm25 / DAILY_LIMIT;
  if (ratio > 1.05) return `${ratio.toFixed(1)} times India's daily limit of ${DAILY_LIMIT}`;
  if (ratio >= 0.95) return `About at India's daily limit of ${DAILY_LIMIT}`;
  return `${Math.round((1 - ratio) * 100)}% below India's daily limit of ${DAILY_LIMIT}`;
}
