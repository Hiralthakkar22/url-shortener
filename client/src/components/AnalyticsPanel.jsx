export default function AnalyticsPanel({ data, loading, onClose }) {
  if (!data && !loading) return null;

  return (
    <section className="card analytics" aria-live="polite">
      <div className="section-head">
        <h2>Analytics {data && <span className="muted">/{data.shortCode}</span>}</h2>
        <button className="btn small" onClick={onClose}>Close</button>
      </div>

      {loading || !data ? (
        <p className="muted">Loading...</p>
      ) : (
        <>
          <div className="stats">
            <div className="stat">
              <span className="stat-value">{data.totalClicks}</span>
              <span className="muted small">Total clicks</span>
            </div>
            <div className="stat">
              <span className="stat-value">{new Date(data.createdAt).toLocaleDateString()}</span>
              <span className="muted small">Created</span>
            </div>
            <div className="stat">
              <span className="stat-value">
                {data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : "Never"}
              </span>
              <span className="muted small">{data.isExpired ? "Expired" : "Expires"}</span>
            </div>
          </div>

          <p className="label small">Clicks in the last 7 days</p>
          <DailyChart days={data.dailyClicks} />

          <div className="analytics-foot">
            <div className="truncate">
              <p className="label small">Original URL</p>
              <a href={data.originalUrl} target="_blank" rel="noreferrer" title={data.originalUrl}>
                {data.originalUrl}
              </a>
            </div>
            <img className="qr small" src={data.qrCode} alt={`QR code for ${data.shortUrl}`} />
          </div>
        </>
      )}
    </section>
  );
}

function DailyChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.clicks));
  return (
    <div className="chart" role="img" aria-label="Daily clicks bar chart">
      {days.map((d) => (
        <div className="bar-col" key={d.date} title={`${d.date}: ${d.clicks} clicks`}>
          <span className="bar-value">{d.clicks}</span>
          <div className="bar" style={{ height: `${(d.clicks / max) * 100}%` }} />
          <span className="bar-label">
            {new Date(`${d.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" })}
          </span>
        </div>
      ))}
    </div>
  );
}
