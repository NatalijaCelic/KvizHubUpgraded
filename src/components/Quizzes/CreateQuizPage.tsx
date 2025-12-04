// src/components/Admin/CreateQuizPage.tsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createQuiz,
  getQuizDetails,
  updateQuiz,
  getCategories
} from "../../services/quizService";
import type { QuizCreateDto, QuizDetailsDto, QuestionDto } from "../../types/quiz";
import "../../styles/results.css"; // ⬅️ za results-bg, quizlist-title, table-wrap

const emptyQuestion = (): QuestionDto => ({
  type: "single",
  text: "",
  options: [{ text: "", isCorrect: true }, { text: "", isCorrect: false }],
  correctTextAnswer: null
});

export default function CreateQuizPage() {
  const navigate = useNavigate();
  const { id } = useParams(); // ako postoji => edit
  const isEdit = !!id;

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [model, setModel] = useState<QuizCreateDto>({
    title: "",
    description: "",
    category: "",
    difficulty: "easy",
    timeLimitSeconds: 600,
    questions: []
  });

  const [categories, setCategories] = useState<string[]>([]);
  const [catMode, setCatMode] = useState<"existing" | "new">("existing");
  const [catExisting, setCatExisting] = useState<string>("");
  const [catNew, setCatNew] = useState<string>("");

  useEffect(() => {
    async function load() {
      if (!isEdit) return;
      setLoading(true); setErr(null);
      try {
        const data: QuizDetailsDto = await getQuizDetails(Number(id));
        setModel({
          title: data.title,
          description: data.description ?? "",
          category: data.category,
          difficulty: data.difficulty,
          timeLimitSeconds: data.timeLimitSeconds,
          questions: data.questions ?? []
        });
      } catch (e: any) {
        setErr(e?.response?.data?.error || e?.message || "Failed to load quiz.");
      } finally { setLoading(false); }
    }
    load();
  }, [id, isEdit]);

  useEffect(() => {
    (async () => {
      try {
        const list = await getCategories();
        setCategories(list);

        if (isEdit) {
          const current = model.category;
          if (current) {
            if (list.includes(current)) {
              setCatMode("existing");
              setCatExisting(current);
            } else {
              setCatMode("new");
              setCatNew(current);
            }
          }
        }
      } catch {}
    })();
  }, [isEdit, model.category]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    const chosenCategory = catMode === "existing" ? catExisting : catNew.trim();

    if (!chosenCategory) {
      setErr("Please choose or enter a category.");
      return;
    }
    if (catMode === "new" && categories.some(c => c.toLowerCase() === chosenCategory.toLowerCase())) {
      setErr("Category already exists. Choose it from the list.");
      return;
    }

    const payload: QuizCreateDto = { ...model, category: chosenCategory };

    try {
      if (isEdit) {
        await updateQuiz(Number(id), payload);
      } else {
        const { id: newId } = await createQuiz(payload);
        return navigate(`/admin/quizzes/${newId}/edit`, { replace: true });
      }
      navigate("/admin/quizzes");
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || "Save failed.");
    }
  }

  // helpers za pitanja (NE dirano)
  const addQuestion = () => setModel(m => ({ ...m, questions: [...m.questions, emptyQuestion()] }));
  const removeQuestion = (idx: number) => setModel(m => ({
    ...m, questions: m.questions.filter((_, i) => i !== idx)
  }));
  const updateQuestion = (idx: number, patch: Partial<QuestionDto>) => setModel(m => {
    const next = [...m.questions];
    const q = { ...next[idx], ...patch };

    if (q.type === "text") {
      q.options = [];
      if (!q.correctTextAnswer) q.correctTextAnswer = "";
    } else if (q.type === "tf") {
      q.options = [
        { text: "True", isCorrect: q.options?.[0]?.isCorrect ?? true },
        { text: "False", isCorrect: q.options?.[1]?.isCorrect ?? false }
      ];
      q.correctTextAnswer = null;
    } else {
      if (!q.options || q.options.length < 2) {
        q.options = [{ text: "", isCorrect: true }, { text: "", isCorrect: false }];
      }
      q.correctTextAnswer = null;
    }

    next[idx] = q;
    return { ...m, questions: next };
  });

  const updateOption = (qIdx: number, optIdx: number, patch: Partial<{ text: string; isCorrect: boolean }>) =>
    setModel(m => {
      const next = [...m.questions];
      const q = { ...next[qIdx] };
      const opts = [...(q.options || [])];
      opts[optIdx] = { ...opts[optIdx], ...patch };

      if (q.type === "single" && patch.isCorrect) {
        for (let i = 0; i < opts.length; i++) {
          opts[i] = { ...opts[i], isCorrect: i === optIdx };
        }
      }

      q.options = opts;
      next[qIdx] = q;
      return { ...m, questions: next };
    });

  const addOption = (qIdx: number) => setModel(m => {
    const next = [...m.questions];
    const q = { ...next[qIdx] };
    q.options = [...(q.options || []), { text: "", isCorrect: false }];
    next[qIdx] = q;
    return { ...m, questions: next };
  });

  const removeOption = (qIdx: number, optIdx: number) => setModel(m => {
    const next = [...m.questions];
    const q = { ...next[qIdx] };
    q.options = (q.options || []).filter((_, i) => i !== optIdx);
    next[qIdx] = q;
    return { ...m, questions: next };
  });

  const difficulties = useMemo(() => ["easy", "medium", "hard"], []);

  return (
    <div className="results-bg">
      <div className="container py-4">

        {/* Header u istom stilu */}
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <h2 className="quizlist-title m-0">{isEdit ? "Edit quiz" : "Create quiz"}</h2>
            <div className="text-muted small">
              {isEdit ? "Update quiz settings & questions" : "Set up quiz meta and add questions"}
            </div>
          </div>
        </div>

        {loading && <div className="text-muted">Loading…</div>}
        {err && <div className="text-danger mb-3">{err}</div>}

        {!loading && (
          <form onSubmit={onSubmit} className="vstack gap-3">

            {/* META u kartici */}
            <div className="table-wrap shadow-sm p-3">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Title</label>
                  <input className="form-control"
                        value={model.title}
                        onChange={e => setModel({ ...model, title: e.target.value })} required />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Category</label>

                  <select
                    className="form-select mb-2"
                    value={catMode === "existing" ? (catExisting || "") : "__NEW__"}
                    onChange={(e) => {
                      if (e.target.value === "__NEW__") {
                        setCatMode("new");
                        setCatNew(model.category || "");
                      } else {
                        setCatMode("existing");
                        setCatExisting(e.target.value);
                      }
                    }}
                  >
                    <option value="">-- choose category --</option>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    <option value="__NEW__">➕ Add new…</option>
                  </select>

                  {catMode === "new" && (
                    <input
                      className="form-control"
                      placeholder="Type a new category"
                      value={catNew}
                      onChange={e => setCatNew(e.target.value)}
                    />
                  )}
                </div>

                <div className="col-12">
                  <label className="form-label">Description</label>
                  <textarea className="form-control"
                            rows={2}
                            value={model.description ?? ""}
                            onChange={e => setModel({ ...model, description: e.target.value })}/>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Difficulty</label>
                  <select className="form-select"
                          value={model.difficulty}
                          onChange={e => setModel({ ...model, difficulty: e.target.value as any })}>
                    {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Time limit (seconds)</label>
                  <input type="number" min={30} step={30}
                        className="form-control"
                        value={model.timeLimitSeconds}
                        onChange={e => setModel({ ...model, timeLimitSeconds: Number(e.target.value) })} />
                </div>
              </div>
            </div>

            {/* QUESTIONS header */}
            <div className="d-flex justify-content-between align-items-center">
              <h3 className="h5 m-0">Questions ({model.questions.length})</h3>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={addQuestion}>
                + Add question
              </button>
            </div>

            {/* Svako pitanje kao “kartica” u istom stilu */}
            {model.questions.map((q, qIdx) => (
              <div key={qIdx} className="table-wrap shadow-sm p-3">
                <div className="d-flex gap-2 align-items-start">
                  <div className="flex-grow-1">
                    <label className="form-label">Question text</label>
                    <input className="form-control mb-2"
                          value={q.text}
                          onChange={e => updateQuestion(qIdx, { text: e.target.value })} />

                    <div className="row g-2">
                      <div className="col-md-4">
                        <label className="form-label">Type</label>
                        <select className="form-select"
                                value={q.type}
                                onChange={e => updateQuestion(qIdx, { type: e.target.value as any })}>
                          <option value="single">Single choice</option>
                          <option value="multiple">Multiple choice</option>
                          <option value="tf">True/False</option>
                          <option value="text">Text answer</option>
                        </select>
                      </div>

                      {q.type === "text" && (
                        <div className="col-md-8">
                          <label className="form-label">Correct text answer</label>
                          <input className="form-control"
                                value={q.correctTextAnswer ?? ""}
                                onChange={e => updateQuestion(qIdx, { correctTextAnswer: e.target.value })}/>
                        </div>
                      )}
                    </div>

                    {(q.type === "single" || q.type === "multiple" || q.type === "tf") && (
                      <div className="mt-3">
                        <div className="d-flex justify-content-between align-items-center">
                          <strong>Options</strong>
                          {q.type !== "tf" && (
                            <button type="button" className="btn btn-sm btn-outline-secondary"
                                    onClick={() => addOption(qIdx)}>
                              + Add option
                            </button>
                          )}
                        </div>

                        <div className="vstack gap-2 mt-2">
                          {(q.options || []).map((opt, optIdx) => (
                            <div key={optIdx} className="d-flex gap-2">
                              <input className="form-control"
                                    placeholder={`Option ${optIdx + 1}`}
                                    value={opt.text}
                                    onChange={e => updateOption(qIdx, optIdx, { text: e.target.value })}/>
                              <div className="form-check d-flex align-items-center px-2">
                                <input className="form-check-input"
                                      type="checkbox"
                                      checked={!!opt.isCorrect}
                                      onChange={e => updateOption(qIdx, optIdx, { isCorrect: e.target.checked })}/>
                                <label className="form-check-label ms-1">Correct</label>
                              </div>
                              {q.type !== "tf" && (
                                <button type="button"
                                        className="btn btn-outline-danger"
                                        onClick={() => removeOption(qIdx, optIdx)}>
                                  ×
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <button type="button" className="btn btn-outline-danger"
                            onClick={() => removeQuestion(qIdx)}>
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {/* ACTIONS */}
            <div className="d-flex gap-2">
              <button className="btn btn-primary" type="submit">
                {isEdit ? "Save changes" : "Create quiz"}
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => navigate(-1)}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
