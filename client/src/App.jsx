import { useCallback, useEffect, useState } from "react";
import ShortenForm from "./components/ShortenForm";
import ResultCard from "./components/ResultCard";
import HistoryTable from "./components/HistoryTable";
import AnalyticsPanel from "./components/AnalyticsPanel";
import { deleteUrl, getAnalytics, getUrls } from "./api";
import { useCopy } from "./useCopy";

const PAGE_SIZE = 5;

export default function App() {
  const [result, setResult] = useState(null);
  const [urls, setUrls] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const { copied, copy } = useCopy();

  const loadUrls = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const res = await getUrls(page, PAGE_SIZE);
      if (res.data.length === 0 && page > 1) return loadUrls(page - 1);
      setUrls(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setNotice(`Could not load history: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUrls(1);
  }, [loadUrls]);

  function handleCopy(text) {
    copy(text);
    flash("Short URL copied to clipboard");
  }

  function flash(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 2500);
  }

  function handleCreated(created) {
    setResult(created);
    loadUrls(1);
  }

  async function handleDelete(shortCode) {
    if (!window.confirm(`Delete /${shortCode}? The short link will stop working.`)) return;
    try {
      await deleteUrl(shortCode);
      if (result?.shortCode === shortCode) setResult(null);
      if (analytics?.shortCode === shortCode) setAnalytics(null);
      flash("Short URL deleted");
      loadUrls(pagination.page);
    } catch (err) {
      flash(err.message);
    }
  }

  async function handleAnalytics(shortCode) {
    setAnalyticsLoading(true);
    setAnalytics(null);
    try {
      setAnalytics(await getAnalytics(shortCode));
    } catch (err) {
      flash(err.message);
    } finally {
      setAnalyticsLoading(false);
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <img className="logo" src="/favicon.svg" alt="" />
        <h1>Shortly</h1>
        <p className="muted">Turn long links into short, shareable ones and see how often they are opened.</p>
      </header>

      <main>
        <ShortenForm onCreated={handleCreated} />
        <ResultCard result={result} copied={copied} onCopy={handleCopy} />
        <AnalyticsPanel
          data={analytics}
          loading={analyticsLoading}
          onClose={() => {
            setAnalytics(null);
            setAnalyticsLoading(false);
          }}
        />
        <HistoryTable
          urls={urls}
          pagination={pagination}
          loading={loading}
          copied={copied}
          onCopy={handleCopy}
          onDelete={handleDelete}
          onAnalytics={handleAnalytics}
          onPage={loadUrls}
        />
      </main>

      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );
}
