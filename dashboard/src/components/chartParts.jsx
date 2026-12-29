// Pieces shared by the three charts, so they look and behave the same.
export function Panel({ title, subtitle, legend, className = "", children }) {
  return (
    <section className={`panel ${className}`}>
      <h3>{title}</h3>
      <p className="muted">{subtitle}</p>
      {legend && (
        <ul className="legend">
          {legend.map((item) => (
            <li key={item.label}>
              <i className={`key ${item.shape}`} style={{ "--key": item.color }} />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      <div className="plot">{children}</div>
    </section>
  );
}

// rows: (point) => [{ label, value, color }]
export function ChartTooltip({ active, payload, title, rows }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="tooltip">
      <p>{title(point)}</p>
      {rows(point).map((row) => (
        <div key={row.label}>
          {row.color && <i style={{ background: row.color }} />}
          <strong>{row.value}</strong> {row.label}
        </div>
      ))}
    </div>
  );
}
