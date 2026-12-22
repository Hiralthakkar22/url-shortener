export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/+$/, "");

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(body.details?.[0]?.message || body.error || "Something went wrong");
    error.status = res.status;
    throw error;
  }
  return body;
}

export const shortenUrl = (payload) =>
  request("/api/shorten", { method: "POST", body: JSON.stringify(payload) });

export const getUrls = (page = 1, limit = 5) => request(`/api/urls?page=${page}&limit=${limit}`);

export const getAnalytics = (shortCode) => request(`/api/analytics/${encodeURIComponent(shortCode)}`);

export const deleteUrl = (shortCode) =>
  request(`/api/urls/${encodeURIComponent(shortCode)}`, { method: "DELETE" });
