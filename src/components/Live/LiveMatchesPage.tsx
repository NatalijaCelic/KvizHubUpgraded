import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyDuels } from "../../services/liveMatchesService";
import type { MyDuelSummary } from "../../types/liveMatch";
import { getQuizzes } from "../../services/quizService";
import type { QuizListDto } from "../../types/quiz";
import "../../styles/results.css";

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60); const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function LiveMatchesPage() {
  const [items, setItems] = useState<MyDuelSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [quizId, setQuizId] = useState<number | "">("");
  const [quizzes, setQuizzes] = useState<QuizListDto[]>([]);
  const navigate = useNavigate();

  useEffect(() => { (async () => { try { setQuizzes(await getQuizzes()); } catch {} })(); }, []);

  const quizOptions = useMemo(
    () => [{ id: "", title: "All quizzes" } as any].concat(
      quizzes.map(q => ({ id: q.id, title: q.title }))
    ),
    [quizzes]
  );

  async function load() {
    setLoading(true); setErr(null);
    try {
      const data = await getMyDuels(typeof quizId === "number" ? quizId : undefined);
      setItems(data);
    } catch (e: any) {
      setErr(e?.message || "Failed to load live matches.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [quizId]);

  const stats = useMemo(() => {
    const total = items.length;
    const wins = items.filter(i => i.isWinner).length;
    const avg = total ? Math.round(items.reduce((a, b) => a + (b.score ?? 0), 0) / total) : 0;
    return { total, wins, avg };
  }, [items]);

  return (
    <div className="results-bg">
      <div className="container py-4">
        {/* Naslov + filter */}
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <h2 className="quizlist-title m-0">My live matches</h2>
            <div className="text-muted small">Head-to-head history & performance</div>
          </div>

          <div className="d-flex gap-2">
            <select
              className="form-select"
              style={{ width: 260 }}
              value={quizId as any}
              onChange={e => setQuizId(e.target.value ? Number(e.target.value) : "")}
            >
              {quizOptions.map(o => (
                <option key={o.id} value={o.id}>{o.title}</option>
              ))}
            </select>
            <button className="btn btn-outline-secondary" onClick={() => setQuizId("")}>Clear</button>
          </div>
        </div>

        {/* Mini statistika */}
        <div className="row g-3 mb-3">
          <div className="col-12 col-md-4">
            <div className="stat-card shadow-sm">
              <div className="stat-label">Matches</div>
              <div className="stat-value">{stats.total}</div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="stat-card shadow-sm">
              <div className="stat-label">Wins</div>
              <div className="stat-value">{stats.wins}</div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="stat-card shadow-sm">
              <div className="stat-label">Avg score</div>
              <div className="stat-value">{stats.avg}</div>
            </div>
          </div>
        </div>

        {loading && <div className="text-muted">Loading...</div>}
        {err && <div className="text-danger">{err}</div>}

        {/* Tabela */}
        <div className="table-wrap shadow-sm">
          <div className="table-responsive">
            <table className="table table-modern align-middle m-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Quiz</th>
                  <th>Your score</th>
                  <th>Opponents</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map(it => (
                  <tr key={it.matchId} className="row-hover">
                    <td className="text-nowrap">{new Date(it.startedAt).toLocaleString()}</td>
                    <td>{it.quizTitle}</td>
                    <td className="fw-semibold">
                      {it.score}{it.isWinner ? " 🏆" : ""}
                    </td>
                    <td>{it.opponents || "-"}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => navigate(`/live/results/${it.matchId}`)}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}

                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty-state text-center p-4 m-2">
                        <div className="empty-emoji">🎮</div>
                        <div className="fw-semibold">No live matches yet</div>
                        <div className="text-muted small">Join or start a duel to see it here.</div>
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
