import { formatDate, formatNumber } from "../lib/format.js";

export default function DailyTable({ city, series }) {
  return (
    <details className="table-section">
      <summary>Show {city.city_name}'s daily numbers as a table</summary>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Daily numbers">
        <table>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">PM2.5</th>
              <th scope="col">7-day PM2.5</th>
              <th scope="col">Rank</th>
              <th scope="col">Low °C</th>
              <th scope="col">Average °C</th>
              <th scope="col">High °C</th>
              <th scope="col">Rain mm</th>
            </tr>
          </thead>
          <tbody>
            {[...series].reverse().map((day) => (
              <tr key={day.local_date}>
                <th scope="row">{formatDate(day.local_date)}</th>
                <td>{formatNumber(day.avg_pm2_5, 1)}</td>
                <td>{formatNumber(day.pm2_5_7d_avg, 1)}</td>
                <td>{day.avg_pm2_5 == null ? "–" : day.pollution_rank}</td>
                <td>{formatNumber(day.min_temp_c, 1)}</td>
                <td>{formatNumber(day.avg_temp_c, 1)}</td>
                <td>{formatNumber(day.max_temp_c, 1)}</td>
                <td>{formatNumber(day.rain_mm, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
