import { useState } from "react";
import { BANDS, bandIndex } from "../lib/air.js";
import { formatDate, formatNumber } from "../lib/format.js";

// One row per city, one cell per day, most polluted city first.
export default function CityGrid({ cities, dates, rowsByCity, selectedId, onSelect }) {
  const [hovered, setHovered] = useState(null);
  const latestDate = dates.at(-1);
  const pm25 = (cityId, date) => rowsByCity[cityId]?.[date]?.avg_pm2_5;

  const sorted = [...cities].sort(
    (a, b) => (pm25(b.city_id, latestDate) ?? -1) - (pm25(a.city_id, latestDate) ?? -1)
  );

  return (
    <section className="grid-section">
      <div className="grid-head">
        <div>
          <h3>All {cities.length} cities, day by day</h3>
          <p className="muted" aria-live="off">
            {hovered
              ? `${hovered.city}, ${formatDate(hovered.date)}: ${
                  hovered.value == null
                    ? "no reading"
                    : `${formatNumber(hovered.value)} µg/m³, ${BANDS[bandIndex(hovered.value)].label.toLowerCase()}`
                }`
              : "Average PM2.5, most polluted first. Pick a city to see its details."}
          </p>
        </div>
        <ul className="legend">
          {BANDS.map((band, i) => (
            <li key={band.label}>
              <i className={`swatch band-${i}`} />
              {band.label}
            </li>
          ))}
        </ul>
      </div>

      <ol className="city-grid" onPointerLeave={() => setHovered(null)}>
        {sorted.map((city) => (
          <li key={city.city_id}>
            <button
              aria-pressed={city.city_id === selectedId}
              aria-label={`${city.city_name}, ${formatNumber(pm25(city.city_id, latestDate))} micrograms per cubic metre`}
              onClick={() => onSelect(city.city_id)}
            >
              <span className="city-name">{city.city_name}</span>
              <span className="cells">
                {dates.map((date) => {
                  const value = pm25(city.city_id, date);
                  return (
                    <i
                      key={date}
                      className={value == null ? "missing" : `band-${bandIndex(value)}`}
                      onPointerEnter={() =>
                        setHovered({ city: city.city_name, date, value })
                      }
                    />
                  );
                })}
              </span>
              <span className="city-value">{formatNumber(pm25(city.city_id, latestDate))}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="grid-axis muted">
        <span>{formatDate(dates[0])}</span>
        <span>{formatDate(latestDate)}</span>
      </div>
    </section>
  );
}
