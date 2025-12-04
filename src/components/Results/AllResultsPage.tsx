import React, { useEffect, useState } from "react";
import { getAllAttempts } from "../../services/attemptService";
import type { AdminAttemptItem } from "../../types/attempt";
import "../../styles/results.css"; 

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function AllResultsPage() {
  const [items, setItems] = useState<AdminAttemptItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [q, setQ] = useState("");

  async function load() {
    setLoading(true); setErr(null);
    try {
      const data = await getAllAttempts(q ? { q } : {});
      setItems(data);
    } catch (e: any) {
      setErr(e?.response?.data?.error || e.message || "Failed to load.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setTimeout(load, 300); 
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="results-bg">
      <div className="container py-4">

        <div className="page-header d-flex align-items-end justify-content-between flex-wrap gap-2 mb-3">
          <div className="page-title min-w-0">
            <h2 className="quizlist-title m-0">All results</h2>
            <div className="text-muted small">Admin overview of all attempts</div>
          </div>
          <div className="header-actions d-flex">
            <input
              className="form-control"
              placeholder="Search by user or quiz…"
              value={q}
              onChange={e => setQ(e.target.value)}
              style={{ width: "min(320px, 60vw)" }}
            />
          </div>
        </div>

        {loading && <div className="text-muted">Loading...</div>}
        {err && <div className="text-danger">{err}</div>}

        <div className="table-wrap shadow-sm">
          <div className="table-responsive">
            <table className="table table-modern align-middle m-0">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Quiz</th>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Percent</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {items.map(it => {
                  const percent = it.percent ?? (it.totalQuestions ? Math.round(100 * it.correctCount / it.totalQuestions) : 0);
                  return (
                    <tr key={it.attemptId} className="row-hover">
                      <td>{it.username} (#{it.userId})</td>
                      <td className="text-truncate" style={{ maxWidth: 260 }}>{it.quizTitle}</td>
                      <td className="text-nowrap">{new Date(it.startedAt).toLocaleString()}</td>
                      <td>{it.correctCount} / {it.totalQuestions}</td>
                      <td className="fw-semibold">{percent}%</td>
                      <td>{fmtDuration(it.durationSeconds)}</td>
                    </tr>
                  );
                })}

                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state text-center p-4 m-2">
                        <div className="empty-emoji">🔎</div>
                        <div className="fw-semibold">No attempts found</div>
                        <div className="text-muted small">Try a different search query.</div>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
