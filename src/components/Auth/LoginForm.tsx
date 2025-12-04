import React, { FormEvent } from "react";

type Props = {
  usernameOrEmail: string;
  password: string;
  loading?: boolean;
  error?: string | null;
  onChange: (field: "usernameOrEmail" | "password", value: string) => void;
  onSubmit: (e: FormEvent) => void;
};

export default function LoginForm({
  usernameOrEmail,
  password,
  loading,
  error,
  onChange,
  onSubmit,
}: Props) {
  return (
    <form onSubmit={onSubmit}>
      {/* Email / username */}
      <div className="mb-3">
        <label htmlFor="login-username" className="form-label">
          Email or Username
        </label>
        <input
          id="login-username"
          className="form-control"
          placeholder="admin or admin@kvizhub.local"
          value={usernameOrEmail}
          onChange={(e) => onChange("usernameOrEmail", e.target.value)}
          required
          autoComplete="username"
        />
      </div>

      {/* Password */}
      <div className="mb-3">
        <label htmlFor="login-password" className="form-label">Password</label>
        <input
          id="login-password"
          type="password"
          className="form-control"
          value={password}
          onChange={(e) => onChange("password", e.target.value)}
          required
          autoComplete="current-password"
        />
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <button className="btn btn-primary w-100 mb-3" type="submit" disabled={loading}>
        {loading ? "Logging in..." : "Login"}
      </button>

      <div className="text-center">
        <p>You don`t have account? <a href="/register">Register here</a></p>
      </div>
    </form>
  );
}
