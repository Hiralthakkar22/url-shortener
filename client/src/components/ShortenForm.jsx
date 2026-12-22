import { useState } from "react";
import { shortenUrl } from "../api";

export default function ShortenForm({ onCreated }) {
  const [url, setUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!url.trim()) return setError("Please paste a long URL first");

    setLoading(true);
    try {
      const result = await shortenUrl({
        url: url.trim(),
        customCode: customCode.trim() || undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      });
      onCreated(result);
      setUrl("");
      setCustomCode("");
      setExpiresAt("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card shorten-form" onSubmit={handleSubmit} noValidate>
      <label htmlFor="long-url" className="label">Paste a long URL</label>
      <div className="input-row">
        <input
          id="long-url"
          type="url"
          placeholder="https://www.example.com/products/electronics/mobile-phones/samsung-galaxy"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-invalid={Boolean(error)}
        />
        <button type="submit" className="btn primary" disabled={loading}>
          {loading ? "Shortening..." : "Shorten"}
        </button>
      </div>

      <button type="button" className="link-btn" onClick={() => setShowOptions((v) => !v)}>
        {showOptions ? "Hide options" : "More options (custom code, expiry)"}
      </button>

      {showOptions && (
        <div className="options">
          <div>
            <label htmlFor="custom-code" className="label small">Custom short code (optional)</label>
            <input
              id="custom-code"
              placeholder="e.g. my-link"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="expires-at" className="label small">Expires on (optional)</label>
            <input
              id="expires-at"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
