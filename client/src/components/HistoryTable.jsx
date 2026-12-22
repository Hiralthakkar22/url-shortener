export default function HistoryTable({ urls, pagination, loading, copied, onCopy, onDelete, onAnalytics, onPage }) {
  return (
    <section className="card">
      <div className="section-head">
        <h2>URL history</h2>
        <span className="muted small">{pagination.total} total</span>
      </div>

      {loading && urls.length === 0 ? (
        <p className="muted">Loading...</p>
      ) : urls.length === 0 ? (
        <p className="muted">No short URLs yet. Create your first one above.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Original URL</th>
                <th>Short URL</th>
                <th className="num">Clicks</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {urls.map((u) => (
                <tr key={u.id}>
                  <td className="truncate" title={u.originalUrl}>{u.originalUrl}</td>
                  <td>
                    <a className="short-link" href={u.shortUrl} target="_blank" rel="noreferrer">
                      /{u.shortCode}
                    </a>
                  </td>
                  <td className="num">{u.clickCount}</td>
                  <td>
                    <span className={`badge ${u.isExpired ? "expired" : "active"}`}>
                      {u.isExpired ? "Expired" : "Active"}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="btn small" onClick={() => onCopy(u.shortUrl)}>
                        {copied === u.shortUrl ? "Copied!" : "Copy"}
                      </button>
                      <button className="btn small" onClick={() => onAnalytics(u.shortCode)}>Analytics</button>
                      <button className="btn small danger" onClick={() => onDelete(u.shortCode)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="pager">
          <button className="btn small" disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>
            Previous
          </button>
          <span className="muted small">Page {pagination.page} of {pagination.totalPages}</span>
          <button
            className="btn small"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onPage(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
