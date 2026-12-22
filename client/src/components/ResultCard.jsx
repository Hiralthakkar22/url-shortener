export default function ResultCard({ result, copied, onCopy }) {
  if (!result) return null;
  const isCopied = copied === result.shortUrl;

  return (
    <section className="card result" aria-live="polite">
      <div className="result-main">
        <p className="label small">Your short URL</p>
        <a className="short-link big" href={result.shortUrl} target="_blank" rel="noreferrer">
          {result.shortUrl}
        </a>
        <p className="muted truncate" title={result.originalUrl}>{result.originalUrl}</p>
        <div className="actions">
          <button className="btn primary" onClick={() => onCopy(result.shortUrl)}>
            {isCopied ? "Copied!" : "Copy"}
          </button>
          <a className="btn" href={result.qrCode} download={`${result.shortCode}-qr.png`}>
            Download QR
          </a>
        </div>
        {result.expiresAt && (
          <p className="muted small">Expires {new Date(result.expiresAt).toLocaleString()}</p>
        )}
      </div>
      <img className="qr" src={result.qrCode} alt={`QR code for ${result.shortUrl}`} />
    </section>
  );
}
