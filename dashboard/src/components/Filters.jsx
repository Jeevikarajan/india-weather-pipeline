export default function Filters({
  cities, cityId, onCityChange, ranges, days, onDaysChange,
}) {
  return (
    <div className="filters">
      <fieldset className="segments">
        <legend className="sr-only">Date range</legend>
        {ranges.map((range) => (
          <label key={range}>
            <input
              type="radio"
              name="range"
              checked={range === days}
              onChange={() => onDaysChange(range)}
            />
            <span>{range} days</span>
          </label>
        ))}
      </fieldset>
      <select
        aria-label="City"
        value={cityId}
        onChange={(event) => onCityChange(event.target.value)}
      >
        {cities.map((city) => (
          <option key={city.city_id} value={city.city_id}>
            {city.city_name}
          </option>
        ))}
      </select>
    </div>
  );
}
