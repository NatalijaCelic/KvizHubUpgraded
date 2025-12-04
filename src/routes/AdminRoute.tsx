import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminRoute() {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const isAdmin = typeof role === "string" && /admin/i.test(role); 
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
