import React, { useState, FormEvent } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import LoginForm from "./LoginForm";
import LoginError from "./LoginError";

import bg from "../../assets/images/loginBackground.jpg";  
import "../../styles/auth.css";                             
import "../../styles/results.css";


export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      if (password.length < 6) throw new Error("Password must have at least 8 characters.");
      await login(usernameOrEmail, password);
      navigate("/quizzes", { replace: true });
    } catch (ex: any) {
      const apiMsg =
        ex?.response?.data?.error ||
        ex?.response?.data?.message ||
        ex?.message ||
        "Invalid credentials.";
      setErr(apiMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page" style={{ backgroundImage: `url(${bg})` }}>
      <div className="container d-flex align-items-center justify-content-center" style={{ minHeight: "100vh" }}>
        <div className="row w-100 justify-content-center">
          <div className="col-12 col-sm-10 col-md-8 col-lg-5">
            <div className="card shadow border-0 auth-card">
              <div className="card-body p-4 p-md-5">
                <h1 className="login-title">Login</h1>

                <LoginError message={err} />

                <LoginForm
                  usernameOrEmail={usernameOrEmail}
                  password={password}
                  loading={loading}
                  error={err}
                  onChange={(f, v) => (f === "usernameOrEmail" ? setUsernameOrEmail(v) : setPassword(v))}
                  onSubmit={onSubmit}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
