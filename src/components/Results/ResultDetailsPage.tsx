import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getAttemptDetails, getAttemptDetailsAdmin, getMyAttempts } from "../../services/attemptService";
import type { AttemptDetailsDto, MyAttemptItem } from "../../types/attempt";
import ResultsView from "../Play/ResultsView";
import ProgressChart, { ProgressPoint } from "./ProgressChart";
import { useAuth } from "../../context/AuthContext";
import "../../styles/results.css"; 

export default function ResultDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const isAdmin = typeof role === "string" && /admin/i.test(role);

  const [data, setData] = useState<AttemptDetailsDto | null>(null);
  const [progress, setProgress] = useState<ProgressPoint[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const d = isAdmin
          ? await getAttemptDetailsAdmin(Number(id))
          : await getAttemptDetails(Number(id));
        setData(d);

        if (!isAdmin) {
          const all: MyAttemptItem[] = await getMyAttempts(d.quizId);
          const sorted = [...all].sort(
            (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
          );
          const points: ProgressPoint[] = sorted.map(a => ({
            label: new Date(a.startedAt).toLocaleString(),
            percent: a.percent ?? (a.totalQuestions ? Math.round(100 * a.correctCount / a.totalQuestions) : 0),
          }));
          setProgress(points);
        } else {
          setProgress([]);
        }
      } catch (e: any) {
        setErr(e?.response?.data?.error || e?.message || "Failed to load details.");
      }
    })();
  }, [id, isAdmin]);

  if (err) return <div className="container py-4 text-danger">{err}</div>;
  if (!data) return <div className="container py-4 text-muted">Loading...</div>;

  const backTo = isAdmin ? "/admin/results" : "/results";

  return (
    <div className="results-bg">
      <div className="container py-4">
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <h2 className="quizlist-title m-0">Result details</h2>
            <div className="text-muted small">{data.quizTitle}</div>
          </div>
        </div>

        {/* Glavni prikaz rezultata */}
        <div className="table-wrap shadow-sm p-3 mb-3">
          <ResultsView details={data} onBack={() => navigate(backTo)} />
        </div>

        {/* Graf napretka samo za sopstvene pokušaje */}
        {!isAdmin && progress.length > 0 && (
          <div className="table-wrap shadow-sm p-3">
            <ProgressChart data={progress} title={`Progress – ${data.quizTitle}`} />
          </div>
        )}
      </div>
    </div>
  );
}
