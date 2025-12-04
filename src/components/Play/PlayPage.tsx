import React, { useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Timer from "./Timer";
import { submitAttempt, getAttemptDetails } from "../../services/attemptService";
import type {
  PlayQuestionDto,
  StartAttemptResponseDto,
  SubmitAnswerDto,
  AttemptDetailsDto,
} from "../../types/attempt";
import "../../styles/results.css"; 
import "../../styles/play.css";
import ResultsView from "./ResultsView";

type LocationState = StartAttemptResponseDto;

type AnswerState = {
  [questionId: number]: { selected: number[]; text: string };
};

function Question({
  q,
  value,
  onChange,
}: {
  q: PlayQuestionDto;
  value: { selected: number[]; text: string };
  onChange: (next: { selected: number[]; text: string }) => void;
}) {
  return (
    <div className="table-wrap shadow-sm p-3 mb-3">
      <div className="d-flex justify-content-between align-items-start">
        <h5 className="m-0 mb-2">{q.text}</h5>
        <span className="badge bg-light text-dark text-uppercase">{q.type}</span>
      </div>

      {q.type === "text" ? (
        <input
          className="form-control"
          value={value.text}
          onChange={(e) => onChange({ ...value, text: e.target.value })}
          placeholder="Type your answer..."
        />
      ) : (
        <div className="vstack gap-2">
          {q.options.map((o) => {
            const isMulti = q.type === "multiple";
            const isChecked = value.selected.includes(o.id);
            return (
              <label key={o.id} className="form-check">
                <input
                  className="form-check-input"
                  type={isMulti ? "checkbox" : "radio"}
                  name={`q_${q.id}`}
                  checked={isChecked}
                  onChange={() => {
                    if (isMulti) {
                      const set = new Set<number>(value.selected);
                      isChecked ? set.delete(o.id) : set.add(o.id);
                      onChange({ ...value, selected: Array.from(set) });
                    } else {
                      onChange({ ...value, selected: [o.id] });
                    }
                  }}
                />
                <span className="form-check-label">{o.text}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PlayPage() {
  const navigate = useNavigate();
  const { attemptId } = useParams();
  const location = useLocation();
  const state = location.state as LocationState | undefined;

  if (!state) {
    return (
      <div className="results-bg">
        <div className="container py-5">
          <div className="alert alert-warning">
            Attempt could not be restored. Please start the quiz again.
          </div>
          <button className="btn btn-primary" onClick={() => navigate("/quizzes")}>
            Back to quizzes
          </button>
        </div>
      </div>
    );
  }

  const { questions, timeLimitSeconds } = state;

  const initial: AnswerState = useMemo(() => {
    const obj: AnswerState = {};
    for (const q of questions) obj[q.id] = { selected: [], text: "" };
    return obj;
  }, [questions]);

  const [answers, setAnswers] = useState<AnswerState>(initial);
  const [submitting, setSubmitting] = useState(false);
  const [details, setDetails] = useState<AttemptDetailsDto | null>(null);

  async function doSubmit(expired = false) {
    if (submitting || details) return;
    setSubmitting(true);

    const payloadAnswers: SubmitAnswerDto[] = questions.map((q) => {
      const a = answers[q.id];
      if (q.type === "text") {
        return { questionId: q.id, textAnswer: a.text.trim() || undefined };
      }
      return {
        questionId: q.id,
        selectedOptionIds: a.selected.length ? a.selected : undefined,
      };
    });

    try {
      const id = Number(attemptId);
      await submitAttempt(id, { answers: payloadAnswers }); 
      const d = await getAttemptDetails(id);              
      setDetails(d);
    } catch (e: any) {
      alert(e?.response?.data?.error || "Submit failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (details) {
    return (
      <div className="results-bg">
        <div className="container py-4">
          <div className="table-wrap shadow-sm p-3">
            <ResultsView details={details} onBack={() => navigate("/quizzes")} />
          </div>
        </div>
      </div>
    );
  }

  const subtitle =
    `${questions.length} questions` +
    (timeLimitSeconds ? ` • limit ${Math.floor(timeLimitSeconds / 60)}m` : "");

  return (
    <div className="results-bg">
      <div className="container py-4">
        <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
          <div>
            <h2 className="quizlist-title m-0">Play</h2>
            <div className="text-muted small text-truncate">{subtitle}</div>
          </div>

          <div className="d-flex align-items-center gap-3">
            <Timer seconds={timeLimitSeconds} onExpire={() => doSubmit(true)} />
            <button
              className="btn btn-success"
              disabled={submitting}
              onClick={() => doSubmit(false)}
            >
              {submitting ? "Submitting..." : "Finish"}
            </button>
          </div>
        </div>

        {questions.map((q) => (
          <Question
            key={q.id}
            q={q}
            value={answers[q.id]}
            onChange={(next) => setAnswers((prev) => ({ ...prev, [q.id]: next }))}
          />
        ))}
      </div>
    </div>
  );
}
