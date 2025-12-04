import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getQuizzes, deleteQuiz, getCategories } from "../../services/quizService";
import type { QuizListDto } from "../../types/quiz";
import AdminQuizCard from "./AdminQuizCard";

export default function AdminQuizListPage() {
  const [items, setItems] = useState<QuizListDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [category, setCategory] = useState<string>("");
  const [q, setQ] = useState<string>("");

  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const cats = await getCategories();
        if (alive) setAllCategories(cats);
      } catch {}
      try {
        if (!alive) return;
        setLoading(true); setErr(null);
        const data = await getQuizzes({});
        if (alive) setItems(data);
      } catch (e: any) {
        if (alive) setErr(e?.response?.data?.error || e?.message || "Failed to load quizzes.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        setLoading(true); setErr(null);
        const data = await getQuizzes({
          category: category || undefined,
          q: q || undefined,
        });
        if (alive) setItems(data);
      } catch (e: any) {
        if (alive) setErr(e?.response?.data?.error || e?.message || "Failed to load quizzes.");
      } finally {
        if (alive) setLoading(false);
      }
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [category, q]);

  async function onDelete(qz: QuizListDto) {
    if (!window.confirm(`Delete quiz "${qz.title}"?`)) return;
    try {
      await deleteQuiz(qz.id);
      setItems(s => s.filter(i => i.id !== qz.id));
    } catch (e: any) {
      alert(e?.response?.data?.error || e?.message || "Delete failed.");
    }
  }

  function resetFilters() {
    setCategory("");
    setQ("");
  }

  return (
    <div className="quizlist-bg">
      <div className="container py-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="quizlist-title m-0">Manage quizzes</h2>
          <button className="btn btn-primary" onClick={() => navigate("/admin/quizzes/new")}>
            + Create new quiz
          </button>
        </div>

        <div className="card border-0 shadow-sm bg-white/80 filter-card mb-3">
          <div className="card-body">
            <div className="row g-2 align-items-end">
              <div className="col-sm-4">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="">All</option>
                  {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-sm-4">
                <label className="form-label">Search</label>
                <input
                  className="form-control"
                  placeholder="e.g. JavaScript"
                  value={q}
                  onChange={e => setQ(e.target.value)}
                />
              </div>
              <div className="col-sm-4 d-flex gap-2 justify-content-sm-end">
                <button className="btn btn-outline-secondary" onClick={resetFilters}>
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>

        {loading && <div className="text-muted">Loading…</div>}
        {err && <div className="text-danger">{err}</div>}

        <div className="quizzes-grid">
          {items.map(q => (
            <AdminQuizCard
              key={q.id}
              quiz={q}
              onEdit={(qq) => navigate(`/admin/quizzes/${qq.id}/edit`)}
              onDelete={onDelete}
            />
          ))}
        </div>

        {!loading && !err && items.length === 0 && (
          <div className="text-muted mt-3">No quizzes for selected filters.</div>
        )}
      </div>
    </div>
  );
}
