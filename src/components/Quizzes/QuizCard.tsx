import React from "react";
import { QuizListDto } from "../../types/quiz";

type Props = {
  quiz: QuizListDto;
  onStart: (quiz: QuizListDto) => void;
  onDuel?: (quiz: QuizListDto) => void;
};

function secondsToMin(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} min${s ? ` ${s}s` : ""}` : `${s}s`;
}

export default function QuizCard({ quiz, onStart, onDuel }: Props) {
  return (
    <div className="card h-100 shadow-sm quiz-card">
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <span className="badge bg-secondary text-uppercase">{quiz.category}</span>
          <span className="badge bg-info text-dark">{quiz.difficulty}</span>
        </div>

        <h5 className="card-title">{quiz.title}</h5>

        <div className="text-muted small mt-2">
          <div>Number of questions: <strong>{quiz.questionCount}</strong></div>
          <div>Time limit: <strong>{secondsToMin(quiz.timeLimitSeconds)}</strong></div>
        </div>

        <div className="mt-auto pt-3 d-grid gap-2">
          <button className="btn btn-outline-primary" onClick={() => onStart(quiz)}>
            Start quiz
          </button>
          {onDuel && (
            <button className="btn btn-outline-secondary" onClick={() => onDuel(quiz)}>
              Play vs player
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
