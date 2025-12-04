import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getQuizAdminDetails,
  updateQuiz,
  updateQuestion,
  createQuestion
} from "../../services/quizService";
import type {
  QuizAdminDetailsDto,
  QuestionAdminDto,
  QuestionDto
} from "../../types/quiz";
import "../../styles/results.css"; 

const emptyNewQuestion = (): QuestionAdminDto => ({
  id: -Date.now(),
  type: "single",
  text: "",
  options: [
    { id: -1, text: "", isCorrect: true },
    { id: -2, text: "", isCorrect: false },
  ],
  correctTextAnswer: null,
});

const normalizeQuestion = (q: QuestionAdminDto): QuestionAdminDto => {
  if (q.type === "tf") {
    const t = q.options.find(o => o.text.toLowerCase() === "true") ?? { id: -1, text: "True", isCorrect: true };
    const f = q.options.find(o => o.text.toLowerCase() === "false") ?? { id: -2, text: "False", isCorrect: false };
    return { ...q, options: [t, f], correctTextAnswer: null };
  }
  if (q.type === "text") {
    return { ...q, options: [], correctTextAnswer: q.correctTextAnswer ?? "" };
  }
  if (!q.options || q.options.length < 2) {
    return {
      ...q,
      options: [
        { id: -1, text: "", isCorrect: true },
        { id: -2, text: "", isCorrect: false }
      ],
      correctTextAnswer: null
    };
  }
  return { ...q, correctTextAnswer: null };
};

export default function AdminEditQuizPage() {
  const { id } = useParams();
  const quizId = Number(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [meta, setMeta] = useState<Pick<QuizAdminDetailsDto,
    "title" | "description" | "category" | "difficulty" | "timeLimitSeconds"
  >>({ title: "", description: "", category: "", difficulty: "easy", timeLimitSeconds: 600 });

  const [questions, setQuestions] = useState<QuestionAdminDto[]>([]);
  const [resetAllAttempts, setResetAllAttempts] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true); setErr(null);
      try {
        const d = await getQuizAdminDetails(quizId);
        setMeta({
          title: d.title,
          description: d.description ?? "",
          category: d.category,
          difficulty: d.difficulty,
          timeLimitSeconds: d.timeLimitSeconds
        });
        setQuestions(d.questions.map(normalizeQuestion));
      } catch (e: any) {
        setErr(e?.response?.data?.error || e?.message || "Failed to load quiz.");
      } finally {
        setLoading(false);
      }
    })();
  }, [quizId]);

  const difficulties = useMemo(() => ["easy", "medium", "hard"], []);

  const patchQuestion = (idx: number, patch: Partial<QuestionAdminDto>) =>
    setQuestions(prev => {
      const next = [...prev];
      next[idx] = normalizeQuestion({ ...next[idx], ...patch });
      return next;
    });

  const patchOption = (
    qIdx: number,
    optIdx: number,
    patch: Partial<{ text: string; isCorrect: boolean }>
  ) => setQuestions(prev => {
    const next = [...prev];
    const q = { ...next[qIdx] };
    const opts = [...q.options];

    opts[optIdx] = { ...opts[optIdx], ...patch };

    if (q.type === "single" && patch.isCorrect) {
      for (let i = 0; i < opts.length; i++) {
        opts[i] = { ...opts[i], isCorrect: i === optIdx };
      }
    }

    q.options = opts;
    next[qIdx] = q;
    return next;
  });

  const addOption = (qIdx: number) => setQuestions(prev => {
    const next = [...prev];
    const q = { ...next[qIdx] };
    q.options = [...(q.options || []), { id: Date.now(), text: "", isCorrect: false }];
    next[qIdx] = q;
    return next;
  });

  const removeOption = (qIdx: number, optIdx: number) => setQuestions(prev => {
    const next = [...prev];
    const q = { ...next[qIdx] };
    q.options = (q.options || []).filter((_, i) => i !== optIdx);
    next[qIdx] = q;
    return next;
  });

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    try {
      await updateQuiz(quizId, {
        title: meta.title,
        description: meta.description ?? null,
        category: meta.category,
        difficulty: meta.difficulty,
        timeLimitSeconds: meta.timeLimitSeconds
      });

      let didReset = false;

      for (const q of questions) {
        const t = q.type;

        if (t === "text") {
          const ans = (q.correctTextAnswer ?? "").trim();
          if (!ans) {
            setErr(`Text question "${q.text || ""}" mora imati CorrectTextAnswer.`);
            return;
          }
        } else {
          const opts = q.options || [];
          if (opts.length === 0) {
            setErr(`Question "${q.text || ""}" mora imati opcije.`);
            return;
          }

          if (t === "single") {
            const correct = opts.filter(o => o.isCorrect).length;
            if (correct !== 1) {
              setErr(`Single question "${q.text || ""}" mora imati TAČNO jednu tačnu opciju.`);
              return;
            }
          }
          if (t === "multiple") {
            const correct = opts.filter(o => o.isCorrect).length;
            if (correct < 2) {
              setErr(`Multiple question "${q.text || ""}" mora imati bar dvije tačne opcije.`);
              return;
            }
          }
          if (t === "tf") {
            const correct = opts.filter(o => o.isCorrect).length;
            if (opts.length !== 2 || correct !== 1) {
              setErr(`True/False question "${q.text || ""}" mora imati 2 opcije i TAČNO jednu tačnu.`);
              return;
            }
          }
        }

        const dto: QuestionDto = {
          type: q.type,
          text: q.text,
          correctTextAnswer: q.type === "text" ? (q.correctTextAnswer ?? "") : null,
          options:
            q.type === "text"
              ? []
              : (q.options || []).map(o => ({ text: o.text, isCorrect: !!o.isCorrect }))
        };

        const doReset = resetAllAttempts && !didReset;

        if (q.id > 0) {
          await updateQuestion(quizId, q.id, dto, doReset);
        } else {
          const created = await createQuestion(quizId, dto, doReset);
          q.id = created.id;
        }

        if (doReset) didReset = true;
      }

      navigate("/admin/quizzes");
    } catch (e: any) {
      setErr(e?.response?.data?.error || e?.message || "Save failed.");
    }
  }

  if (loading) return <div className="container py-4">Loading…</div>;

  return (
    <div className="results-bg">
      <div className="container py-4">

        <div className="d-flex align-items-end justify-content-between mb-3">
          <h2 className="quizlist-title m-0">Edit quiz</h2>
          <div className="text-muted small">
            ID #{quizId} • {questions.length} question{questions.length === 1 ? "" : "s"}
          </div>
        </div>

        {err && <div className="text-danger mb-3">{err}</div>}

        {/* Meta sekcija kao kartica */}
        <div className="table-wrap shadow-sm p-3 mb-3">
          <form onSubmit={onSave} className="vstack gap-3">
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Title</label>
                <input className="form-control"
                       value={meta.title}
                       onChange={e => setMeta({ ...meta, title: e.target.value })} required />
              </div>
              <div className="col-md-6">
                <label className="form-label">Category</label>
                <input className="form-control"
                       value={meta.category}
                       onChange={e => setMeta({ ...meta, category: e.target.value })} required />
              </div>
              <div className="col-12">
                <label className="form-label">Description</label>
                <textarea className="form-control" rows={2}
                          value={meta.description ?? ""}
                          onChange={e => setMeta({ ...meta, description: e.target.value })}/>
              </div>
              <div className="col-md-4">
                <label className="form-label">Difficulty</label>
                <select className="form-select"
                        value={meta.difficulty}
                        onChange={e => setMeta({ ...meta, difficulty: e.target.value as any })}>
                  {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label">Time limit (seconds)</label>
                <input type="number" min={30} step={30}
                       className="form-control"
                       value={meta.timeLimitSeconds}
                       onChange={e => setMeta({ ...meta, timeLimitSeconds: Number(e.target.value) })}/>
              </div>
              <div className="col-md-4 d-flex align-items-end">
                <div className="form-check">
                  <input id="resetAttempts" className="form-check-input" type="checkbox"
                         checked={resetAllAttempts}
                         onChange={e => setResetAllAttempts(e.target.checked)} />
                  <label className="form-check-label" htmlFor="resetAttempts">
                    Reset all attempts on save
                  </label>
                </div>
              </div>
            </div>

            {/* Questions header */}
            <div className="d-flex justify-content-between align-items-center">
              <h3 className="h5 m-0">Questions ({questions.length})</h3>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setQuestions(prev => [...prev, emptyNewQuestion()])}
              >
                + Add question
              </button>
            </div>

            {/* Svako pitanje kao table-wrap kartica */}
            {questions.map((q, qIdx) => (
              <div key={q.id} className="table-wrap shadow-sm p-3">
                <div className="d-flex gap-2 align-items-start">
                  <div className="flex-grow-1">
                    <label className="form-label">Question text</label>
                    <input className="form-control mb-2"
                           value={q.text}
                           onChange={e => patchQuestion(qIdx, { text: e.target.value })} />

                    <div className="row g-2">
                      <div className="col-md-4">
                        <label className="form-label">Type</label>
                        <select className="form-select"
                                value={q.type}
                                onChange={e => patchQuestion(qIdx, { type: e.target.value as any })}>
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
                                 onChange={e => patchQuestion(qIdx, { correctTextAnswer: e.target.value })}/>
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
                            <div key={opt.id ?? optIdx} className="d-flex gap-2">
                              <input className="form-control"
                                     placeholder={`Option ${optIdx + 1}`}
                                     value={opt.text}
                                     onChange={e => patchOption(qIdx, optIdx, { text: e.target.value })}/>
                              <div className="form-check d-flex align-items-center px-2">
                                <input className="form-check-input"
                                       type="checkbox"
                                       checked={!!opt.isCorrect}
                                       onChange={e => patchOption(qIdx, optIdx, { isCorrect: e.target.checked })}/>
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
                </div>
              </div>
            ))}

            {/* Actions */}
            <div className="d-flex gap-2">
              <button className="btn btn-primary" type="submit">Save changes</button>
              <button className="btn btn-secondary" type="button" onClick={() => navigate(-1)}>
                Cancel
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
