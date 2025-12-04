import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { getLeaderboard } from "../../services/leaderboardService";
import { getQuizzes } from "../../services/quizService";
import type { LeaderboardEntryDto, LeaderboardResponseDto } from "../../types/leaderboard";
import type { QuizListDto } from "../../types/quiz";
import "../../styles/results.css"; 

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function LeaderboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState<QuizListDto[]>([]);
  const [quizId, setQuizId] = useState<number | null>(null);
  const [period, setPeriod] = useState<"weekly" | "monthly" | "all">(
    (searchParams.get("period") as any) || "all"
  );

  const [data, setData] = useState<LeaderboardResponseDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await getQuizzes();
        setQuizzes(list);
        const fromUrl = Number(searchParams.get("quizId"));
        if (fromUrl) setQuizId(fromUrl);
        else if (list.length) setQuizId(list[0].id);
      } catch (e: any) {
        setErr(e?.response?.data?.error || e?.message || "Failed to load quizzes.");
      }
    })();
  }, []); 

  useEffect(() => {
    if (!quizId) return;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const res = await getLeaderboard(quizId, period);
        setData(res);
        setSearchParams({ quizId: String(quizId), period });
      } catch (e: any) {
        setErr(e?.response?.data?.error || e?.message || "Failed to load leaderboard.");
      } finally {
        setLoading(false);
      }
    })();
  }, [quizId, period, setSearchParams]);

  const selectedQuiz = useMemo(
    () => quizzes.find((q) => q.id === quizId)?.title || "",
    [quizzes, quizId]
  );

  return (
    <div className="results-bg">
      <div className="container py-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h2 className="quizlist-title m-0">Leaderboard</h2>
          <button
            className="btn btn-outline-secondary"
            onClick={() => navigate("/quizzes")}
          >
            Back to quizzes
          </button>
        </div>

        {/* Filters */}
        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-md-6">
            <label className="form-label">Quiz</label>
            <select
              className="form-select"
              value={quizId ?? ""}
              onChange={(e) => setQuizId(Number(e.target.value))}
            >
              {quizzes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-3">
            <label className="form-label">Period</label>
            <select
              className="form-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="all">All time</option>
            </select>
          </div>
        </div>

        {loading && <div className="text-muted">Loading…</div>}
        {err && <div className="text-danger">{err}</div>}

        {!loading && !err && data && (
          <>
            {/* Me rank card */}
            {data.me && (
              <div className="alert alert-info d-flex justify-content-between align-items-center">
                <div>
                  <strong>Your rank:</strong> #{data.me.rank} • {selectedQuiz} • {period}
                </div>
                <div className="small text-nowrap">
                  Score: <strong>{data.me.score}</strong> • Duration:{" "}
                  <strong>{fmtDuration(data.me.durationSeconds)}</strong>
                </div>
              </div>
            )}

            <div className="table-responsive">
              <table className="table table-modern align-middle m-0">
                <thead>
                  <tr>
                    <th style={{ width: 80 }}>Rank</th>
                    <th>User</th>
                    <th style={{ width: 120 }}>Score</th>
                    <th style={{ width: 120 }}>Duration</th>
                    <th style={{ width: 220 }}>Finished at</th>
                  </tr>
                </thead>
                <tbody>
                  {data.entries.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-muted">
                        No results for this period.
                      </td>
                    </tr>
                  )}
                  {data.entries.map((e: LeaderboardEntryDto) => {
                    const isMe = data.me && e.userId === data.me.userId;
                    return (
                      <tr
                        key={`${e.userId}-${e.finishedAt}`}
                        className={isMe ? "table-primary" : ""}
                      >
                        <td>#{e.rank}</td>
                        <td>{e.username}</td>
                        <td>{e.score}</td>
                        <td>{fmtDuration(e.durationSeconds)}</td>
                        <td>{new Date(e.finishedAt).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
