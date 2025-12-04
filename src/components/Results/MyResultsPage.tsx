import React, { useEffect, useMemo, useState } from "react";
import { getMyAttempts } from "../../services/attemptService";
import type { MyAttemptItem } from "../../types/attempt";
import { useNavigate } from "react-router-dom";
import "../../styles/results.css"; 

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function ResultsListPage() {
  const [items, setItems] = useState<MyAttemptItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      setLoading(true); setErr(null);
      try {
        const data = await getMyAttempts();
        setItems(data);
      } catch (e: any) {
        setErr(e?.response?.data?.error || e.message || "Failed to load.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    if (!items.length) return { total: 0, avg: 0, best: 0 };
    const percents = items.map(it =>
      it.percent ?? (it.totalQuestions ? Math.round(100 * it.correctCount / it.totalQuestions) : 0)
    );
    const total = items.length;
    const avg = Math.round(percents.reduce((a, b) => a + b, 0) / total);
    const best = Math.max(...percents);
    return { total, avg, best };
  }, [items]);

  if (loading) return <div className="container py-4 text-muted">Loading...</div>;
  if (err) return <div className="container py-4 text-danger">{err}</div>;

  return (
    <div className="results-bg">
      <div className="container py-4">
        {/* Naslov */}
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <h2 className="quizlist-title m-0">My results</h2>
            <div className="text-muted small">Your quiz history & performance</div>
          </div>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-md-4">
            <div className="stat-card shadow-sm">
              <div className="stat-label">Attempts</div>
              <div className="stat-value">{stats.total}</div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="stat-card shadow-sm">
              <div className="stat-label">Average</div>
              <div className="stat-value">{stats.avg}%</div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="stat-card shadow-sm">
              <div className="stat-label">Best</div>
              <div className="stat-value">{stats.best}%</div>
            </div>
          </div>
        </div>

        {/* Tabela */}
        <div className="table-wrap shadow-sm">
          <table className="table table-modern align-middle m-0">
            <thead>
              <tr>
                <th>Quiz</th>
                <th>Date</th>
                <th>Score</th>
                <th style={{ width: 220 }}>Percent</th>
                <th>Duration</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map(it => {
                const percent = it.percent ?? (it.totalQuestions ? Math.round(100 * it.correctCount / it.totalQuestions) : 0);
                const barClass =
                  percent >= 80 ? "progress-bar bg-success"
                  : percent >= 50 ? "progress-bar bg-warning"
                  : "progress-bar bg-danger";

                return (
                  <tr key={it.attemptId} className="row-hover">
                    <td>
                      <div className="fw-semibold">{it.quizTitle}</div>
                    </td>
                    <td className="text-nowrap">{new Date(it.startedAt).toLocaleString()}</td>
                    <td>{it.correctCount} / {it.totalQuestions}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <div className="progress progress-thin flex-grow-1" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                          <div className={barClass} style={{ width: `${percent}%` }} />
                        </div>
                        <span className="percent-badge">{percent}%</span>
                      </div>
                    </td>
                    <td>{fmtDuration(it.durationSeconds)}</td>
                    <td>
                      <button
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => navigate(`/results/${it.attemptId}`)}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state text-center p-4">
                      <div className="empty-emoji">📝</div>
                      <div className="fw-semibold">No attempts yet</div>
                      <div className="text-muted small">Start a quiz to see your results here.</div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}
