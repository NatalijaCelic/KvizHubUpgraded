import React, { FormEvent } from "react";

type Props = {
  username: string;
  email: string;
  password: string;
  avatar?: File | null;
  loading?: boolean;
  error?: string | null;
  onChange: (field: "username" | "email" | "password", value: string) => void;
  onFile: (file: File | null) => void;
  onSubmit: (e: FormEvent) => void;
};

export default function RegisterForm({
  username,
  email,
  password,
  avatar,
  loading,
  error,
  onChange,
  onFile,
  onSubmit,
}: Props) {
  return (
    <form onSubmit={onSubmit}>
      <div className="row">
        <div className="col-md-6 mb-3">
          <label className="form-label" htmlFor="reg-username">Username</label>
          <input
            id="reg-username"
            className="form-control"
            value={username}
            onChange={(e) => onChange("username", e.target.value)}
            required
          />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label" htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => onChange("email", e.target.value)}
            required
            autoComplete="email"
          />
        </div>
      </div>

      <div className="mb-3">
        <label className="form-label" htmlFor="reg-password">Password</label>
        <input
          id="reg-password"
          type="password"
          className="form-control"
          value={password}
          onChange={(e) => onChange("password", e.target.value)}
          required
          minLength={6}
          autoComplete="new-password"
        />
      </div>

      <div className="mb-3">
        <label className="form-label" htmlFor="reg-avatar">Profile Image (optional)</label>
        <input
          id="reg-avatar"
          type="file"
          className="form-control"
          accept="image/*"
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
        {avatar && <small className="text-muted">Chosen: {avatar.name}</small>}
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <button type="submit" className="btn btn-primary w-100" disabled={loading}>
        {loading ? "Registrating..." : "Register"}
      </button>
    </form>
  );
}
