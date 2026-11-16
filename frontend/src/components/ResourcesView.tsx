import { useEffect, useMemo, useState } from "react";
import { ApiError, resourcesApi } from "../lib/api";
import type { Resource, User } from "../lib/api";
import {
  ACCESS_FILTERS,
  DEFAULT_FILTERS,
  RESOURCE_TABS,
  applyFilters,
  countByType,
  owners,
  sharers,
} from "../lib/resourceFilters";
import type { AccessFilter, FilterState } from "../lib/resourceFilters";
import type { ResourceType } from "../lib/api";

const selectClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";

/**
 * The resource browser: type tabs + access filters + list. Read-only for now.
 * Admin mode (pass `users`) adds a sidebar to browse the resources of each user.
 */
export default function ResourcesView({
  isAdmin,
  users,
}: {
  isAdmin: boolean;
  users?: User[] | null;
}) {
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ResourceType>("pdf");
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [userQuery, setUserQuery] = useState("");

  useEffect(() => {
    resourcesApi
      .list()
      .then(({ resources }) => setResources(resources))
      .catch((reason: unknown) =>
        setError(
          reason instanceof ApiError
            ? reason.message
            : "Could not load resources.",
        ),
      );
  }, []);

  const filtered = useMemo(
    () => (resources ? applyFilters(resources, filters) : []),
    [resources, filters],
  );
  const counts = useMemo(() => countByType(filtered), [filtered]);
  const visible = filtered.filter((r) => r.type === tab);
  const sharerOptions = useMemo(
    () => (resources ? sharers(resources) : []),
    [resources],
  );
  const people = useMemo(
    () =>
      users
        ? users.map((u) => ({ id: u.id, name: u.username, role: u.role }))
        : (resources ? owners(resources) : []).map((p) => ({
            ...p,
            role: "user" as const,
          })),
    [users, resources],
  );
  // Resources per user under the current access filter (ignoring the selected user), for the sidebar counts.
  const countsByOwner = useMemo(() => {
    const counts = new Map<string, number>();
    if (resources)
      for (const r of applyFilters(resources, { ...filters, ownerId: "" }))
        counts.set(r.ownerId, (counts.get(r.ownerId) ?? 0) + 1);
    return counts;
  }, [resources, filters]);
  const totalForSidebar = useMemo(
    () => [...countsByOwner.values()].reduce((a, b) => a + b, 0),
    [countsByOwner],
  );
  const selectedPerson = people.find((p) => p.id === filters.ownerId);
  const filtersActive = filters.access !== "all" || filters.ownerId !== "";
  const shownPeople = people.filter((p) =>
    p.name.toLowerCase().includes(userQuery.trim().toLowerCase()),
  );
  const activeTab = RESOURCE_TABS.find((t) => t.type === tab)!;

  function setAccess(access: AccessFilter) {
    setFilters((current) => ({
      ...current,
      access,
      sharedBy: access === "shared" ? current.sharedBy : "",
    }));
  }

  if (error)
    return (
      <p
        role="alert"
        className="mt-8 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
      >
        {error}
      </p>
    );
  if (!resources)
    return <p className="mt-8 text-sm text-slate-500">Loading resources…</p>;

  const main = (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
      {isAdmin && (
        <div className="border-b border-slate-100 px-5 pt-4">
          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-900">
              {selectedPerson
                ? `${selectedPerson.name}'s resources`
                : "resources from all users"}
            </span>
          </p>
        </div>
      )}
      {/* Type tabs */}
      <div
        role="tablist"
        aria-label="Resource types"
        className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-3"
      >
        {RESOURCE_TABS.map(({ type, label }) => {
          const selected = type === tab;
          return (
            <button
              key={type}
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(type)}
              className={`-mb-px flex items-center gap-2 whitespace-nowrap rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                selected
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
              }`}
            >
              {label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${selected ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-500"}`}
              >
                {counts[type]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
        <div
          role="group"
          aria-label="Filter by access"
          className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-sm"
        >
          {ACCESS_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setAccess(value)}
              aria-pressed={filters.access === value}
              className={`rounded-md px-3 py-1 text-sm font-medium transition ${
                filters.access === value
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filters.access === "shared" && (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Shared by
            <select
              value={filters.sharedBy}
              onChange={(e) =>
                setFilters({ ...filters, sharedBy: e.target.value })
              }
              className={selectClass}
            >
              <option value="">Anyone</option>
              {sharerOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {filtersActive && (
          <button
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="font-medium text-slate-700">
            No {activeTab.label.toLowerCase()} found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {filtersActive
              ? "Try a different filter or clear the filters."
              : "Nothing has been added here yet."}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visible.map((resource) => (
            <ResourceRow
              key={resource.id}
              resource={resource}
              badge={activeTab.badge}
              showOwnerAlways={isAdmin}
            />
          ))}
        </ul>
      )}
    </div>
  );

  if (!isAdmin) return <div className="mt-8">{main}</div>;

  const sidebar = (
    <aside className="rounded-2xl border border-slate-200 bg-white shadow-sm md:self-start">
      <div className="border-b border-slate-100 p-3">
        <h2 className="px-1 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Users
        </h2>
        <input
          type="search"
          value={userQuery}
          onChange={(e) => setUserQuery(e.target.value)}
          placeholder="Search users…"
          aria-label="Search users"
          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </div>
      <ul className="max-h-60 space-y-0.5 overflow-y-auto p-2 md:max-h-[28rem]">
        {!userQuery.trim() && (
          <UserButton
            label="All users"
            count={totalForSidebar}
            selected={filters.ownerId === ""}
            onClick={() => setFilters({ ...filters, ownerId: "" })}
          />
        )}
        {shownPeople.map((p) => (
          <UserButton
            key={p.id}
            label={p.name}
            tag={p.role === "admin" ? "Admin" : undefined}
            count={countsByOwner.get(p.id) ?? 0}
            selected={filters.ownerId === p.id}
            onClick={() => setFilters({ ...filters, ownerId: p.id })}
          />
        ))}
        {shownPeople.length === 0 && (
          <li className="px-3 py-2 text-sm text-slate-500">No users match.</li>
        )}
      </ul>
    </aside>
  );

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
      {sidebar}
      {main}
    </div>
  );
}

function UserButton({
  label,
  tag,
  count,
  selected,
  onClick,
}: {
  label: string;
  tag?: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        onClick={onClick}
        aria-pressed={selected}
        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
          selected
            ? "bg-indigo-50 font-semibold text-indigo-700"
            : "text-slate-700 hover:bg-slate-50"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{label}</span>
          {tag && (
            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-700">
              {tag}
            </span>
          )}
        </span>
        <span
          className={`text-xs ${selected ? "text-indigo-600" : "text-slate-400"}`}
        >
          {count}
        </span>
      </button>
    </li>
  );
}

function ResourceRow({
  resource,
  badge,
  showOwnerAlways,
}: {
  resource: Resource;
  badge: string;
  showOwnerAlways: boolean;
}) {
  const isPublic = resource.visibility === "public";
  return (
    <li className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-slate-50">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">
        {badge}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-900">{resource.name}</p>
        <p className="mt-0.5 text-sm text-slate-500">
          {resource.isOwn
            ? showOwnerAlways
              ? `${resource.ownerName} (you)`
              : "You"
            : resource.ownerName}
          {resource.isSharedWithMe && !showOwnerAlways
            ? " shared this with you"
            : ""}
          {" · updated "}
          {new Date(resource.updatedAt).toLocaleDateString()}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
        {resource.isSharedWithMe && (
          <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
            Shared with you
          </span>
        )}
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${isPublic ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
        >
          {isPublic ? "Public" : "Private"}
        </span>
      </div>
    </li>
  );
}
