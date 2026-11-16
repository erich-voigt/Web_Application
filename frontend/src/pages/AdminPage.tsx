import { useCallback, useEffect, useState } from "react";
import PendingUsersPanel from "../components/PendingUsersPanel";
import ResourcesView from "../components/ResourcesView";
import { useAuth } from "../context/AuthContext";
import { usersApi } from "../lib/api";
import type { User } from "../lib/api";

type AdminTab = "resources" | "requests";

/** Admin main page: all resources (filterable per user) by default, account requests on a second tab. */
export default function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<AdminTab>("resources");
  const [users, setUsers] = useState<User[] | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  const loadUsers = useCallback(() => {
    usersApi
      .list()
      .then(({ users }) => setUsers(users))
      .catch(() => setUsers([]));
  }, []);

  useEffect(loadUsers, [loadUsers]);

  const tabs: { id: AdminTab; label: string; badge?: number }[] = [
    { id: "resources", label: "Resources" },
    { id: "requests", label: "Account requests", badge: pendingCount },
  ];

  return (
    <section>
      <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        Admin
      </span>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
        Admin dashboard
      </h1>
      <p className="mt-2 text-slate-600">Signed in as {user?.username}.</p>

      <div
        role="tablist"
        aria-label="Admin sections"
        className="mt-6 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
      >
        {tabs.map(({ id, label, badge }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === id
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
            {!!badge && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tab === id ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"}`}
              >
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Both stay mounted so filters are kept and the request count is always up to date. */}
      <div hidden={tab !== "resources"}>
        <ResourcesView isAdmin users={users} />
      </div>
      <div hidden={tab !== "requests"}>
        <PendingUsersPanel
          onCountChange={setPendingCount}
          onApproved={loadUsers}
        />
      </div>
    </section>
  );
}
