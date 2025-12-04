import React, { useEffect, useRef, useState } from "react";
import { LiveClient } from "../../services/liveHub";
import { useAuth } from "../../context/AuthContext";
import type { LiveRoomSummaryDto } from "../../types/liveRoom";
import { useNavigate, useLocation } from "react-router-dom";
import "../../styles/results.css"; 

function useQuery() {
  const { search } = useLocation();
  return new URLSearchParams(search);
}

export default function LiveRoomsPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const query = useQuery();
  const quizFilter = query.get("quiz");

  const clientRef = useRef<LiveClient | null>(null);
  const [rooms, setRooms] = useState<LiveRoomSummaryDto[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const tk = token || localStorage.getItem("token");
    if (!tk) return;
    const client = new LiveClient(() => token || localStorage.getItem("token"));
    clientRef.current = client;

    (async () => {
      try {
        await client.start();
        setLoading(true);
        const list = await client.listRooms(quizFilter ? Number(quizFilter) : undefined);
        setRooms(list);
      } catch (e: any) {
        setErr(e?.message || "Failed to load rooms.");
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      client.stop().catch(() => {});
    };
  }, [token, quizFilter]);

  return (
    <div className="results-bg">
      <div className="container py-4">
        {/* HEADER */}
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <h2 className="quizlist-title m-0">Available live rooms</h2>
            <div className="text-muted small">
              {rooms.length} {rooms.length === 1 ? "room" : "rooms"} open
            </div>
          </div>
        </div>

        {err && <div className="text-danger mb-3">{err}</div>}
        {loading && <div className="text-muted">Loading…</div>}
        {!loading && rooms.length === 0 && (
          <div className="empty-state text-center p-4">
            <div className="empty-emoji">🚪</div>
            <div className="fw-semibold">No open rooms</div>
            <div className="text-muted small">Wait for someone to host a quiz.</div>
          </div>
        )}

        {/* LISTA SOBA */}
        <div className="table-wrap shadow-sm">
          <div className="list-group list-group-flush">
            {rooms.map((r) => (
              <div
                key={r.code}
                className="list-group-item d-flex justify-content-between align-items-center"
              >
                <div>
                  <div>
                    <strong>Room:</strong> {r.code} • <strong>Quiz:</strong> {r.quizId}
                  </div>
                  <div className="small text-muted">
                    Host: {r.hostName} • Players: {r.playerCount} • State: {r.state}
                  </div>
                </div>
                <button
                  className="btn btn-primary"
                  onClick={() => navigate(`/duel/${r.code}`)}
                >
                  Join
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
