import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getQuizzes, startAttempt } from "../../services/quizService";
import { QuizListDto } from "../../types/quiz";
import FilterBar from "./FilterBar";
import QuizCard from "./QuizCard";
import "../../styles/quizzes.css";
import { useAuth } from "../../context/AuthContext";       

export default function QuizListPage() {
  const [items, setItems] = useState<QuizListDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // filter state
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [q, setQ] = useState("");

  const { role } = useAuth();                              
  const navigate = useNavigate();

  useEffect(() => {
    const isAdmin =
      typeof role === "string" && role.toLowerCase().includes("admin");
    if (isAdmin) navigate("/admin/quizzes", { replace: true });
  }, [role, navigate]);                                    

  const categories = useMemo(
    () => Array.from(new Set(items.map(i => i.category))).sort(),
    [items]
  );

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await getQuizzes({
        category: category || undefined,
        difficulty: difficulty || undefined,
        q: q || undefined
      });
      setItems(data);
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const isAdmin =
      typeof role === "string" && role.toLowerCase().includes("admin");
    if (!isAdmin) load();
  }, [role]); 

  function onSubmit(e: React.FormEvent) { e.preventDefault(); load(); }
  function onClear() { setCategory(""); setDifficulty(""); setQ(""); setTimeout(load, 0); }

  async function handleStart(quiz: QuizListDto) {
    try {
      const data = await startAttempt(quiz.id);
      navigate(`/play/${data.attemptId}`, { state: data });
    } catch (e: any) {
      alert(e?.response?.data?.error || "Quiz start was not successful.");
    }
  }

  function handleDuel(quiz: QuizListDto) {
    navigate(`/duel?quiz=${quiz.id}`);
  }
  

return (
  <div className="quizlist-bg">
    <div className="container py-4">
      <h2 className="mb-3 quizlist-title">Quizzes</h2>

      <button className="btn btn-outline-primary" onClick={() => navigate("/duel/rooms")}>
        Show available playrooms
      </button>

      <FilterBar
        category={category}
        difficulty={difficulty}
        q={q}
        categories={categories}
        onChange={(f, v) => {
          if (f === "category") setCategory(v);
          if (f === "difficulty") setDifficulty(v);
          if (f === "q") setQ(v);
        }}
        onSubmit={onSubmit}
        onClear={onClear}
      />

      {loading && <div className="text-muted">Učitavanje...</div>}
      {error && <div className="text-danger">{error}</div>}

      {!loading && !error && items.length === 0 && (
        <div className="text-muted">Nema kvizova za zadate filtere.</div>
      )}

      <div className="quizzes-grid">
        {items.map(q => (
          <QuizCard key={q.id} quiz={q} onStart={handleStart} onDuel={handleDuel} />
        ))}
      </div>
    </div>
  </div>
);

}
