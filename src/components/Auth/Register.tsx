import React, { useState, FormEvent } from "react";
import RegisterForm from "./RegisterForm";
import { register } from "../../services/authService";
import { useNavigate, Link } from "react-router-dom";
import "../../styles/results.css";


export default function Register() {
  const navigate = useNavigate();
  const [username, setU] = useState("");
  const [email, setE] = useState("");
  const [password, setP] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    if (password.length < 8) {
      setErr("Password must be at least 8 characters long.");
      return;
    }
    setLoading(true);
    try {
      await register({ username, email, password, avatar });
      navigate("/login", { replace: true });
    } catch (ex: any) {
      const apiMsg =
        ex?.response?.data?.error ||
        ex?.response?.data?.message ||
        ex?.message ||
        "Registration failed.";
      setErr(apiMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
<section className="milk-hero overflow-hidden hero-typography">
  <div className="container px-4 py-5 px-md-5 text-center text-lg-start my-5">
    <div className="row gx-lg-5 align-items-center mb-5">
      <div className="col-lg-6 mb-5 mb-lg-0" style={{ zIndex: 10 }}>
        <h1 className="my-5 display-5 fw-bold ls-tight" style={{ color: "hsla(219, 42%, 68%, 1.00)" }}>
          Join <br />
          <span style={{ color: "hsla(218, 30%, 48%, 1.00)" }}>KvizHub Community</span>
        </h1>
        <p className="mb-4 opacity-70" style={{ color: "hsla(219, 52%, 73%, 1.00)" }}>
          Register, play quizzes, follow your progress and climb up on Leaderboard.
        </p>
      </div>

      <div className="col-lg-6 mb-5 mb-lg-0 position-relative form-aura">
        <div id="radius-shape-1" className="position-absolute rounded-circle shadow"></div>
        <div id="radius-shape-2" className="position-absolute shadow"></div>

        <div className="card bg-glass border-0 shadow">
          <div className="card-body px-4 py-5 px-md-5">
            <h2 className="h4 text-center mb-4" style={{ color: "#1d305dff", fontWeight: 800 }}>
  Registration
</h2>



            <RegisterForm
              username={username}
              email={email}
              password={password}
              avatar={avatar ?? undefined}
              loading={loading}
              error={err}
              onChange={(f, v) => {
                if (f === "username") setU(v);
                else if (f === "email") setE(v);
                else setP(v);
              }}
              onFile={setAvatar}
              onSubmit={onSubmit}
            />

            <div className="text-center mt-3">
              <small>
                You already have account? <Link to="/login">Login</Link>
              </small>
            </div>
          </div>
        </div>
      </div>
      {/* /col */}
    </div>
  </div>
</section>

  );
}
