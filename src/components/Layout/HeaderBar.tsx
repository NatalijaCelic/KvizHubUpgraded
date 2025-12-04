import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { getMe } from "../../services/userService";
import { Link, useNavigate } from "react-router-dom";
import "./header.css";

export default function HeaderBar() {
  const { username: ctxUsername, logout, role } = useAuth();
  const isAdmin = typeof role === "string" && /admin/i.test(role);
  const [displayName, setDisplayName] = useState<string>(ctxUsername ?? "User");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const me = await getMe();
        if (!mounted) return;
        if (me.username) setDisplayName(me.username);
        if (me.avatarUrl) {
          const api = process.env.REACT_APP_API_URL ?? "";
          setAvatarUrl(me.avatarUrl.startsWith("http") ? me.avatarUrl : `${api}${me.avatarUrl}`);
        }
      } catch {
        
      }
    })();
    return () => { mounted = false; };
  }, [ctxUsername]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  function onLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <header className="app-header border-bottom">
      <div className="container d-flex align-items-center justify-content-between py-3">
        <div className="d-flex align-items-center gap-2">
          <span className="brand">KvizHub</span>

          {isAdmin && (
            <Link to="/admin/quizzes/new" className="btn btn-primary ms-3">
              + Create new quiz
            </Link>
          )}
        </div>

        <div className="position-relative" ref={menuRef}>
  <button
    className={`user-chip ${open ? "is-open" : ""}`}
    onClick={() => setOpen(v => !v)}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls="user-menu"
  >
    {avatarUrl ? (
      <img src={avatarUrl} alt="" className="avatar" />
    ) : (
      <div className="avatar fallback">
        {displayName?.charAt(0)?.toUpperCase() ?? "U"}
      </div>
    )}
    <span className="name d-none d-sm-inline">{displayName}</span>
    <svg className="chev" width="14" height="14" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M5.5 7.5l4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  </button>

  {open && (
    <div id="user-menu" className="user-menu" role="menu">
      {isAdmin ? (
        <>
          <button className="menu-item" onClick={() => go("/admin/quizzes")}>Manage quizzes</button>
          <button className="menu-item" onClick={() => go("/admin/results")}>All results</button>
          <button className="menu-item" onClick={() => go("/leaderboard")}>Leaderboard</button>
        </>
      ) : (
        <>
          <button className="menu-item" onClick={() => go("/quizzes")}>My quizzes</button>
          <button className="menu-item" onClick={() => go("/results")}>My results</button>
          <button className="menu-item" onClick={() => go("/live/results")}>My live duels</button>
          <button className="menu-item" onClick={() => go("/leaderboard")}>Leaderboard</button>
        </>
      )}

      <div className="menu-sep" role="separator" />
      <button className="menu-item danger" onClick={onLogout}>Logout</button>
    </div>
  )}
</div>

      </div>
    </header>
  );
}
