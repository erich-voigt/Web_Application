import { useCallback, useEffect, useState } from "react";
import { ApiError, usersApi } from "../lib/api";
import type { User } from "../lib/api";

/** Admin panel: validate (approve) or reject newly registered accounts. */
export default function PendingUsersPanel({
  onCountChange,
  onApproved,
}: {
  onCountChange?: (count: number) => void;
  onApproved?: () => void;
}) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setUsers((await usersApi.listPending()).users);
      setError(null);
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? reason.message
          : "Could not load pending accounts.",
      );
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (users) onCountChange?.(users.length);
  }, [users, onCountChange]);

  async function act(user: User, action: "approve" | "reject") {
    if (
      action === "reject" &&
      !window.confirm(
        `Reject and delete the registration for ${user.username}?`,
      )
    )
      return;
    setBusyId(user.id);
    setError(null);
    try {
      await (action === "approve"
        ? usersApi.approve(user.id)
        : usersApi.reject(user.id));
      setUsers((current) => current?.filter((u) => u.id !== user.id) ?? null);
      if (action === "approve") onApproved?.();
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : "Something went wrong.",
      );
      await load(); // the list may be stale (e.g. another admin already handled it)
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Account requests
        </h2>
        {users && users.length > 0 && (
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
            {users.length}
          </span>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="mx-6 mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {users === null && !error ? (
        <p className="px-6 py-6 text-sm text-slate-500">Loading…</p>
      ) : users && users.length === 0 ? (
        <p className="px-6 py-6 text-sm text-slate-500">
          No accounts are waiting for approval.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {users?.map((user) => (
            <li
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
            >
              <div>
                <p className="font-medium text-slate-900">{user.username}</p>
                <p className="text-sm text-slate-500">
                  {user.email} · registered{" "}
                  {new Date(user.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => act(user, "approve")}
                  disabled={busyId === user.id}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  Approve
                </button>
                <button
                  onClick={() => act(user, "reject")}
                  disabled={busyId === user.id}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
