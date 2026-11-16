import { Link, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** Shared header for authenticated pages. */
export default function AppLayout() {
  const { user } = useAuth();
  if (!user) return null;
  const homePath = user.role === "admin" ? "/admin" : "/";

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <Link
            to={homePath}
            className="text-lg font-bold tracking-tight text-slate-900"
          >
            Resource Manager
          </Link>
          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold uppercase text-indigo-700">
              {user.username.charAt(0)}
            </span>
            {user.username}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
