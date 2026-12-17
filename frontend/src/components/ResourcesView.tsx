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
import {
  MAX_UPLOAD_MB,
  SUPPORTED_EXTENSIONS_LABEL,
  detectResourceType,
} from "../lib/fileTypes";
import { downloadResource } from "../lib/download";
import DeleteDialog from "./DeleteDialog";
import RenameDialog from "./RenameDialog";
import ResourceRow from "./ResourceRow";
import ShareDialog from "./ShareDialog";
import UploadButton from "./UploadButton";

const selectClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";

type Dialog = { kind: "rename" | "share" | "delete"; resource: Resource };
type Notice = { kind: "success" | "error"; text: string };

function newestFirst(list: Resource[]): Resource[] {
  return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * The resource browser: type tabs, access filters and the list. Selecting a
 * resource reveals its actions (rename, share, delete); the toolbar uploads.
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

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

  // Success messages fade away on their own; errors stay until dismissed.
  useEffect(() => {
    if (notice?.kind !== "success") return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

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

  function changeTab(type: ResourceType) {
    setTab(type);
    setSelectedId(null);
  }

  function replaceResource(updated: Resource) {
    setResources((current) =>
      current
        ? newestFirst(current.map((r) => (r.id === updated.id ? updated : r)))
        : current,
    );
  }

  async function handleDownload(resource: Resource) {
    setNotice(null);
    setDownloadingId(resource.id);
    try {
      await downloadResource(resource);
    } catch (reason) {
      setNotice({
        kind: "error",
        text:
          reason instanceof ApiError
            ? reason.code === "FILE_MISSING"
              ? `The file for "${resource.name}" is not in storage. It may need to be uploaded again.`
              : reason.message
            : "The download failed.",
      });
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleUpload(file: File) {
    setNotice(null);
    const type = detectResourceType(file.name);
    if (!type) {
      setNotice({
        kind: "error",
        text: `"${file.name}" can't be uploaded. Supported types: ${SUPPORTED_EXTENSIONS_LABEL}.`,
      });
      return;
    }
    if (file.size === 0) {
      setNotice({ kind: "error", text: `"${file.name}" is empty.` });
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setNotice({
        kind: "error",
        text: `"${file.name}" is too large (maximum ${MAX_UPLOAD_MB} MB).`,
      });
      return;
    }

    setUploading(true);
    try {
      const { resource } = await resourcesApi.upload(file);
      setResources((current) => newestFirst([resource, ...(current ?? [])]));
      // Jump to the new file: right tab, no filter that could hide it.
      setFilters(DEFAULT_FILTERS);
      setTab(resource.type);
      setSelectedId(resource.id);
      setNotice({
        kind: "success",
        text: `Uploaded "${resource.name}". It is private until you share it.`,
      });
    } catch (reason) {
      setNotice({
        kind: "error",
        text: reason instanceof ApiError ? reason.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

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
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
        <p className="text-sm text-slate-500">
          {isAdmin ? (
            <>
              Showing{" "}
              <span className="font-semibold text-slate-900">
                {selectedPerson
                  ? `${selectedPerson.name}'s resources`
                  : "resources from all users"}
              </span>
            </>
          ) : (
            <>
              <span className="font-semibold text-slate-900">
                {filtered.length}
              </span>{" "}
              {filtered.length === 1 ? "resource" : "resources"}
            </>
          )}
        </p>
        <UploadButton busy={uploading} onFile={handleUpload} />
      </div>

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 px-5 py-3 text-sm ${
            notice.kind === "error"
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-800"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="font-semibold leading-none opacity-70 hover:opacity-100"
          >
            ×
          </button>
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
              onClick={() => changeTab(type)}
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
              selected={resource.id === selectedId}
              downloading={resource.id === downloadingId}
              onSelect={() =>
                setSelectedId((id) => (id === resource.id ? null : resource.id))
              }
              onDownload={() => handleDownload(resource)}
              onRename={() => setDialog({ kind: "rename", resource })}
              onShare={() => setDialog({ kind: "share", resource })}
              onDelete={() => setDialog({ kind: "delete", resource })}
            />
          ))}
        </ul>
      )}

      {dialog?.kind === "rename" && (
        <RenameDialog
          resource={dialog.resource}
          onClose={() => setDialog(null)}
          onRenamed={(updated) => {
            replaceResource(updated);
            setDialog(null);
            setNotice({
              kind: "success",
              text: `Renamed to "${updated.name}".`,
            });
          }}
        />
      )}
      {dialog?.kind === "share" && (
        <ShareDialog
          resource={dialog.resource}
          onClose={() => setDialog(null)}
          onSaved={(updated) => {
            replaceResource(updated);
            setDialog(null);
            setNotice({
              kind: "success",
              text: `Sharing updated for "${updated.name}".`,
            });
          }}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          resource={dialog.resource}
          onClose={() => setDialog(null)}
          onDeleted={(id) => {
            setResources((current) =>
              current ? current.filter((r) => r.id !== id) : current,
            );
            setSelectedId(null);
            setDialog(null);
            setNotice({
              kind: "success",
              text: `Deleted "${dialog.resource.name}".`,
            });
          }}
        />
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
