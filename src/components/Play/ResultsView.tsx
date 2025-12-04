import React, {useMemo} from "react";
import type { AttemptDetailsDto, AttemptDetailsItem } from "../../types/attempt";

function OptionRow({
  text, isCorrect, isSelected,
}: { text: string; isCorrect: boolean; isSelected: boolean }) {
  let cls = "ans";
  if (isCorrect && isSelected) cls += " ans--correct ans--picked";
  else if (isCorrect) cls += " ans--correct";
  else if (isSelected) cls += " ans--wrong ans--picked";
  return <div className={cls}>{text}</div>;
}

function Item({ item }: { item: AttemptDetailsItem }) {
  return (
    <div className="card mb-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start mb-1">
          <h5 className="card-title mb-0">{item.text}</h5>
          <span className={`badge ${item.isCorrect ? "bg-success" : "bg-danger"}`}>
            {item.isCorrect ? "Correct" : "Wrong"}
          </span>
        </div>

        {item.type === "text" ? (
          <div className="mt-2">
            <div className="small text-muted mb-1">Your answer</div>
            <div className={`ans ${item.userTextAnswer?.trim() ? "" : "ans--empty"} ${item.isCorrect ? "ans--correct ans--picked" : "ans--wrong ans--picked"}`}>
              {item.userTextAnswer?.trim() || "—"}
            </div>

            <div className="small text-muted mt-3 mb-1">Correct answer</div>
            <div className="ans ans--correct">{item.correctTextAnswer ?? "—"}</div>
          </div>
        ) : (
          <div className="vstack gap-2 mt-2">
            {item.options.map(o => (
              <OptionRow key={o.id} text={o.text} isCorrect={o.isCorrect} isSelected={o.isSelected} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResultsView({
  details,
  onBack,
}: {
  details: AttemptDetailsDto;
  onBack: () => void;
}) {
  const { totalQuestions, correctCount, durationSeconds, timeExpired, items, quizTitle } = details;
  
    const percent = useMemo(() => {
    if (typeof details.percent === "number") return details.percent;
    const denom = details.totalQuestions || 1;
    return Math.round((details.correctCount * 100) / denom);
  }, [details.percent, details.correctCount, details.totalQuestions]);

  const mm = Math.floor(details.durationSeconds / 60);
  const ss = String(details.durationSeconds % 60).padStart(2, "0");

  return (
    <div className="container py-4">
      <div className="card shadow-sm mb-3">
        <div className="card-body d-flex flex-wrap gap-3 align-items-center justify-content-between">
          <div>
            <h3 className="h4 mb-1">{quizTitle}</h3>
            <div className="text-muted">Results overview</div>
          </div>
          <div className="d-flex gap-3 flex-wrap">
            <div><strong>Score:</strong> {correctCount} / {totalQuestions}</div>
            <div><strong>Percent:</strong> {percent}%</div>
            <div><strong>Duration:</strong> {mm}:{ss}</div>
            {timeExpired && <span className="badge bg-warning text-dark">Time expired</span>}
          </div>
          <button className="btn btn-primary ms-auto" onClick={onBack}>Back to quizzes</button>
        </div>
      </div>

      {items.map(i => <Item key={i.questionId} item={i} />)}
    </div>
  );
}
