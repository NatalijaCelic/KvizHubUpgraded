import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getDuelDetails } from "../../services/liveMatchesService";
import type { LiveMatchDetailsDto } from "../../types/liveMatch";
import "../../styles/results.css"; 

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60); const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function LiveMatchDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<LiveMatchDetailsDto | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setData(await getDuelDetails(Number(id)));
      } catch (e: any) {
        setErr(e?.message || "Failed to load details.");
      }
    })();
  }, [id]);

  if (err) return <div className="container py-4 text-danger">{err}</div>;
  if (!data) return <div className="container py-4 text-muted">Loading...</div>;

  const winner = data.winnerUserId
    ? data.players.find(p => p.userId === data.winnerUserId)
    : undefined;

  return (
    <div className="results-bg">
      <div className="container py-4">

        {/* Header: naslov + dugme, bez raspadanja poravnanja */}
        <div className="page-header d-flex align-items-end justify-content-between flex-wrap gap-2 mb-3">
          <div className="page-title min-w-0">
            <h2 className="quizlist-title m-0 text-truncate">Live match</h2>
            <div className="text-muted small text-truncate">{data.quizTitle}</div>
          </div>
          <div className="header-actions">
            <button className="btn btn-outline-secondary" onClick={() => navigate(-1)}>
              Back
            </button>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-6">
            <div className="table-wrap shadow-sm p-3">
              <dl className="row mb-0">
                <dt className="col-sm-4">Played at</dt>
                <dd className="col-sm-8">{new Date(data.playedAt).toLocaleString()}</dd>

                <dt className="col-sm-4">Duration</dt>
                <dd className="col-sm-8">{fmtDuration(data.durationSeconds)}</dd>

                <dt className="col-sm-4">Questions</dt>
                <dd className="col-sm-8">{data.questionCount}</dd>

                <dt className="col-sm-4">Winner</dt>
                <dd className="col-sm-8">{winner ? `${winner.username} (${winner.score})` : "-"}</dd>
              </dl>
            </div>
          </div>

          <div className="col-12 col-lg-6">
            <div className="table-wrap shadow-sm p-3">
              <h5 className="m-0 mb-3">Scoreboard</h5>
              <ul className="list-group list-modern">
                {data.players
                  .slice() 
                  .sort((a, b) => b.score - a.score)
                  .map(p => (
                    <li key={p.userId} className="list-group-item d-flex justify-content-between align-items-center">
                      <span className="text-truncate">{p.username}</span>
                      <strong>{p.score}</strong>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
