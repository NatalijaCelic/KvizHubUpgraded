import React from "react";

export default function LoginError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <div className="alert alert-danger py-2">{message}</div>;
}
