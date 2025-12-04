import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { LiveClient } from "../../services/liveHub";
import { useAuth } from "../../context/AuthContext";
import "../../styles/results.css"; 

type Player = { userId: number; username: string; score: number };
type Question =
  | { questionId: number; type: "single" | "multiple" | "tf"; text: string; options: { id: number; text: string }[] }
  | { questionId: number; type: "text"; text: string; options: [] };

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export default function LiveDuelPage() {
  const { token } = useAuth();
  const query = useQuery();
  const navigate = useNavigate();
  const { code: codeParam } = useParams(); // /duel/:code (join link)
  const quizIdParam = query.get("quiz");   // /duel?quiz=123 (kreiranje sobe)

  const clientRef = useRef<LiveClient | null>(null);

  // UI state
  const [code, setCode] = useState<string>(codeParam ?? "");
  const [phase, setPhase] = useState<"lobby" | "countdown" | "question" | "finished">("lobby");
  const [players, setPlayers] = useState<Player[]>([]);
  const [endsAt, setEndsAt] = useState<Date | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [textAnswer, setTextAnswer] = useState("");
  const [message, setMessage] = useState<string>("");

  // countdown display
  const [now, setNow] = useState<Date>(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 200);
    return () => clearInterval(t);
  }, []);
  const secondsLeft = useMemo(() => {
    if (!endsAt) return null;
    const diff = Math.ceil((endsAt.getTime() - now.getTime()) / 1000);
    return diff > 0 ? diff : 0;
  }, [endsAt, now]);

  useEffect(() => {
    const tk = token || localStorage.getItem("token");
    if (!tk) return;

    const client = new LiveClient(() => token || localStorage.getItem("token"));
    clientRef.current = client;

    client.on("RoomCreated", (payload: { code: string; quizId: number }) => {
      setCode(payload.code);
      setMessage(`Room code: ${payload.code} — share with the other player.`);
    });

    client.on("PlayerJoined", (p: { userId: number; username: string; players: { userId: number; username: string }[] }) => {
      setPlayers(prev => {
        const m = new Map(prev.map(x => [x.userId, x]));
        for (const it of p.players) if (!m.has(it.userId)) m.set(it.userId, { userId: it.userId, username: it.username, score: 0 });
        if (!m.has(p.userId)) m.set(p.userId, { userId: p.userId, username: p.username, score: 0 });
        return Array.from(m.values());
      });
    });

    client.on("Countdown", (data: { startAtUtc: string }) => {
      setPhase("countdown");
      setEndsAt(new Date(data.startAtUtc));
      setMessage("Match starts...");
    });

    client.on("QuestionStarted", (d: {
      index: number; total: number; questionId: number; type: string; text: string;
      options: { id: number; text: string }[]; endsAtUtc: string;
    }) => {
      setPhase("question");
      setQuestion({
        questionId: d.questionId,
        type: d.type as any,
        text: d.text,
        options: (d.type === "text" ? [] : d.options) as any
      });
      setSelected([]);
      setTextAnswer("");
      setEndsAt(new Date(d.endsAtUtc));
      setMessage(`Question ${d.index}/${d.total}`);
    });

    client.on("ScoreboardUpdated", (lb: { players: Player[] }) => {
      setPlayers(lb.players);
    });

    client.on("QuestionEnded", (payload: { index: number; leaderboard: { players: Player[] } }) => {
      setPlayers(payload.leaderboard.players);
      setMessage(`Question ${payload.index} ended`);
    });

    client.on("MatchOver", (payload: { leaderboard: { players: Player[] }; winnerUserId?: number }) => {
      setPlayers(payload.leaderboard.players);
      setPhase("finished");
      setEndsAt(null);
      const winner = payload.leaderboard.players.find(p => p.userId === payload.winnerUserId);
      setMessage(winner ? `Winner: ${winner.username}` : "Match over");
    });

    (async () => {
      try {
        await client.start();

        if (quizIdParam) {
          const createdCode = await client.createRoom(Number(quizIdParam), 20);
          setCode(createdCode);
        } else if (codeParam) {
          await client.join(codeParam);
          setCode(codeParam);
        }
      } catch (err: any) {
        alert(err?.message || "Live connection failed.");
        navigate(-1);
      }
    })();

    return () => { client.stop().catch(() => {}); };
  }, [token, quizIdParam, codeParam, navigate]);

  function submit() {
    if (!clientRef.current || !question || !code) return;
    if (question.type === "text") {
      clientRef.current.submitAnswer(code, { questionId: question.questionId, textAnswer });
    } else {
      clientRef.current.submitAnswer(code, { questionId: question.questionId, selectedOptionIds: selected });
    }
  }

  return (
    <div className="results-bg">
      <div className="container py-4">
        {/* HEADER – isti pattern: naslov lijevo, badge(vi) desno */}
        <div className="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
          <div>
            <h2 className="quizlist-title m-0">Live duel</h2>
            <div className="text-muted small">
              {phase === "lobby" && "Waiting room"}
              {phase === "countdown" && "Starting soon"}
              {phase === "question" && "Answering"}
              {phase === "finished" && "Finished"}
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            {code && <span className="badge bg-secondary text-uppercase">ROOM {code}</span>}
            {secondsLeft !== null && <span className="badge bg-dark">⏱ {secondsLeft}s</span>}
          </div>
        </div>

        {message && <div className="alert alert-info">{message}</div>}

        {/* LOBBY */}
        {phase === "lobby" && (
          <div className="table-wrap shadow-sm p-3">
            <p className="mb-2">Waiting room.</p>
            {code ? (
              <p className="mb-0">
                Share the code <strong>{code}</strong> with the other player, they should open{" "}
                <code>/duel/{code}</code>.
              </p>
            ) : (
              <p className="mb-0">Preparing…</p>
            )}
          </div>
        )}

        {/* COUNTDOWN */}
        {phase === "countdown" && (
          <div className="table-wrap shadow-sm p-3">
            <h3 className="m-0">Starting in {secondsLeft ?? ""}…</h3>
          </div>
        )}

        {/* QUESTION */}
        {phase === "question" && question && (
          <div className="table-wrap shadow-sm p-3">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <h5 className="m-0">{question.text}</h5>
              <span className="badge bg-light text-dark text-uppercase">{question.type}</span>
            </div>

            {question.type === "text" ? (
              <input
                className="form-control"
                value={textAnswer}
                onChange={e => setTextAnswer(e.target.value)}
                placeholder="Your answer"
              />
            ) : (
              <div className="vstack gap-2">
                {(question.options as any[]).map(o => {
                  const isMulti = question.type === "multiple";
                  const isChecked = selected.includes(o.id);
                  return (
                    <label key={o.id} className="form-check">
                      <input
                        className="form-check-input"
                        type={isMulti ? "checkbox" : "radio"}
                        name={`q_${question.questionId}`}
                        checked={isChecked}
                        onChange={() => {
                          if (isMulti) {
                            const s = new Set(selected);
                            isChecked ? s.delete(o.id) : s.add(o.id);
                            setSelected(Array.from(s));
                          } else {
                            setSelected([o.id]);
                          }
                        }}
                      />
                      <span className="form-check-label">{o.text}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="mt-3 d-flex gap-2">
              <button className="btn btn-success" onClick={submit}>Submit</button>
              <button className="btn btn-secondary" onClick={() => navigate(-1)}>Leave</button>
            </div>
          </div>
        )}

        {/* SCOREBOARD */}
        <div className="table-wrap shadow-sm p-3 mt-3">
          <h5 className="m-0 mb-3">Scoreboard</h5>
          <ul className="list-group list-modern">
            {players.map(p => (
              <li key={p.userId} className="list-group-item d-flex justify-content-between align-items-center">
                <span className="text-truncate">{p.username}</span>
                <strong>{p.score}</strong>
              </li>
            ))}
            {players.length === 0 && (
              <li className="list-group-item text-muted">Waiting for players…</li>
            )}
          </ul>
        </div>

        {/* FINISH */}
        {phase === "finished" && (
          <div className="mt-3 d-flex gap-2">
            <button className="btn btn-primary" onClick={() => navigate("/quizzes")}>Back to quizzes</button>
          </div>
        )}
      </div>
    </div>
  );
}
