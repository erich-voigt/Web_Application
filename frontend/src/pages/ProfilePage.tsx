import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** Read-only profile with log out. Editing username/password comes in a later step. */
export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <section className="mx-auto max-w-lg">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        Profile
      </h1>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-slate-500">Username</dt>
            <dd className="mt-1 font-medium text-slate-900">{user.username}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Email</dt>
            <dd className="mt-1 font-medium text-slate-900">{user.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Role</dt>
            <dd className="mt-1 font-medium capitalize text-slate-900">
              {user.role}
            </dd>
          </div>
        </dl>
        <button
          onClick={handleLogout}
          className="mt-6 inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
        >
          Log out
        </button>
      </div>
    </section>
  );
}
