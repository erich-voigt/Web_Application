import { Navigate, Outlet } from "react-router-dom";
import { homePathFor, useAuth } from "../context/AuthContext";
import type { UserRole } from "../lib/api";

/** Requires a logged-in user, optionally of a specific role. */
export default function ProtectedRoute({ role }: { role?: UserRole }) {
  const { user, loading } = useAuth();
  if (loading)
    return <p className="p-8 text-center text-sm text-slate-500">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role)
    return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}

/** For login/register: logged-in users get sent to their own main page. */
export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading)
    return <p className="p-8 text-center text-sm text-slate-500">Loading…</p>;
  if (user) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}
