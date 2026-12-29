import { BANDS, bandIndex, compareWithLimit } from "../lib/air.js";
import { formatNumber } from "../lib/format.js";

export default function CitySummary({ city, latest, series, cityCount }) {
  const pm25 = latest?.avg_pm2_5;
  const band = bandIndex(pm25);
  const rain = series.reduce((sum, day) => sum + (day.rain_mm ?? 0), 0);

  return (
    <section className="summary" aria-label={`Latest readings for ${city.city_name}`}>
      <div className="headline">
        <h2>
          {city.city_name}
          {city.state !== city.city_name && <span className="muted">{city.state}</span>}
        </h2>
        <p className="hero">
          <strong>{formatNumber(pm25)}</strong>
          <span>
            µg/m³ PM2.5
            {band != null && (
              <b>
                <i className={`swatch band-${band}`} />
                {BANDS[band].label}
              </b>
            )}
          </span>
        </p>
        <p>{compareWithLimit(pm25)}</p>
      </div>

      <dl className="tiles">
        <Tile
          label="Rank, most polluted first"
          value={pm25 == null ? "–" : latest.pollution_rank}
          note={`of ${cityCount} cities`}
        />
        <Tile
          label="7-day average PM2.5"
          value={formatNumber(latest?.pm2_5_7d_avg)}
          note="µg/m³"
        />
        <Tile
          label="Temperature"
          value={`${formatNumber(latest?.avg_temp_c)}°C`}
          note={`${formatNumber(latest?.min_temp_c)}° to ${formatNumber(latest?.max_temp_c)}°`}
        />
        <Tile
          label="Rain"
          value={`${formatNumber(rain, rain > 0 && rain < 10 ? 1 : 0)} mm`}
          note={`total over ${series.length} days`}
        />
      </dl>
    </section>
  );
}

function Tile({ label, value, note }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value} <small>{note}</small>
      </dd>
    </div>
  );
}
