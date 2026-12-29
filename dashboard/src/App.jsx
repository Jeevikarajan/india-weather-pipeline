import { useEffect, useMemo, useState } from "react";
import CityGrid from "./components/CityGrid.jsx";
import CitySummary from "./components/CitySummary.jsx";
import DailyTable from "./components/DailyTable.jsx";
import Filters from "./components/Filters.jsx";
import HourChart from "./components/HourChart.jsx";
import PollutionChart from "./components/PollutionChart.jsx";
import TemperatureChart from "./components/TemperatureChart.jsx";
import { dateRange, formatLongDate } from "./lib/format.js";
import { useApi } from "./lib/useApi.js";

const RANGES = [7, 30, 90];

// The city and range live in the URL, so a view can be bookmarked or shared.
function readUrl() {
  const params = new URLSearchParams(window.location.search);
  const days = Number(params.get("days"));
  return {
    cityId: params.get("city") || "chennai",
    days: RANGES.includes(days) ? days : 30,
  };
}

export default function App() {
  const [{ cityId, days }, setView] = useState(readUrl);

  useEffect(() => {
    window.history.replaceState(null, "", `?city=${cityId}&days=${days}`);
  }, [cityId, days]);

  const cities = useApi("/cities");
  const daily = useApi(`/daily?days=${days}`);

  // Fall back to the first city if the one in the URL doesn't exist.
  const city = cities.data?.find((c) => c.city_id === cityId) ?? cities.data?.[0];
  const hours = useApi(city ? `/hour-of-day/${city.city_id}?days=${days}` : null);

  // rowsByCity.chennai["2026-12-21"] -> that day's row
  const { dates, rowsByCity } = useMemo(() => {
    const rows = daily.data ?? [];
    if (!rows.length) return { dates: [], rowsByCity: {} };
    const byCity = {};
    for (const row of rows) (byCity[row.city_id] ??= {})[row.local_date] = row;
    return {
      dates: dateRange(rows[0].local_date, rows.at(-1).local_date),
      rowsByCity: byCity,
    };
  }, [daily.data]);

  const failed = cities.error || daily.error;
  if (failed && !(cities.data && daily.data)) {
    return (
      <Message title="Can't reach the pipeline's API">
        <p>
          Check that <code>docker compose up</code> is running and that{" "}
          <code>weather_pipeline</code> has finished at least once in Airflow.
        </p>
        <p className="muted">{failed.message}</p>
        <button
          className="button"
          onClick={() => {
            cities.retry();
            daily.retry();
          }}
        >
          Try again
        </button>
      </Message>
    );
  }
  if (!cities.data || !daily.data) return <Message title="Loading readings…" />;
  if (!dates.length || !city) {
    return (
      <Message title="No readings yet">
        <p>
          Run <code>weather_pipeline</code> in Airflow, then reload this page.
        </p>
      </Message>
    );
  }

  const latestDate = dates.at(-1);
  const cityRows = rowsByCity[city.city_id] ?? {};
  const series = dates.map((date) => ({ local_date: date, ...cityRows[date] }));
  const selectCity = (id) => setView((view) => ({ ...view, cityId: id }));

  return (
    <div className="page">
      <header className="masthead">
        <div>
          <h1>India air and weather</h1>
          <p className="muted">Readings for {formatLongDate(latestDate)}</p>
        </div>
        <Filters
          cities={cities.data}
          cityId={city.city_id}
          onCityChange={selectCity}
          ranges={RANGES}
          days={days}
          onDaysChange={(value) => setView((view) => ({ ...view, days: value }))}
        />
      </header>

      {failed && (
        <p className="notice" role="alert">
          Couldn't refresh. You're seeing the last readings that loaded.
        </p>
      )}

      <main className={daily.loading ? "refreshing" : ""} aria-busy={daily.loading}>
        <CitySummary
          city={city}
          latest={cityRows[latestDate]}
          series={series}
          cityCount={cities.data.length}
        />
        <div className="charts">
          <PollutionChart series={series} />
          <HourChart
            hours={hours.data}
            error={hours.error}
            loading={hours.loading}
            days={dates.length}
          />
          <TemperatureChart series={series} />
        </div>
        <CityGrid
          cities={cities.data}
          dates={dates}
          rowsByCity={rowsByCity}
          selectedId={city.city_id}
          onSelect={selectCity}
        />
        <DailyTable city={city} series={series} />
      </main>

      <footer className="muted">
        Data from <a href="https://open-meteo.com">Open-Meteo</a> and the Copernicus
        Atmosphere Monitoring Service. Air quality is modelled, not measured by ground
        stations.
      </footer>
    </div>
  );
}

function Message({ title, children }) {
  return (
    <div className="message">
      <h1>{title}</h1>
      {children}
    </div>
  );
}
