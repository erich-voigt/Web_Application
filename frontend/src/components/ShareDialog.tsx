import { useEffect, useMemo, useState } from "react";
import { ApiError, resourcesApi, usersApi } from "../lib/api";
import type { DirectoryUser, Resource, ResourceVisibility } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { inputClass } from "./AuthCard";
import Modal from "./Modal";
import { primaryButton, secondaryButton } from "./ui";

const ACCESS_OPTIONS: {
  value: ResourceVisibility;
  label: string;
  hint: string;
}[] = [
  {
    value: "private",
    label: "Private",
    hint: "Only you, administrators and the people you choose below.",
  },
  {
    value: "public",
    label: "Public",
    hint: "Everyone with an account can see it.",
  },
];

/** Make a resource public, or share it with a specific list of users. */
export default function ShareDialog({
  resource,
  onClose,
  onSaved,
}: {
  resource: Resource;
  onClose: () => void;
  onSaved: (resource: Resource) => void;
}) {
  const { user: me } = useAuth();
  const [people, setPeople] = useState<DirectoryUser[] | null>(null);
  const [visibility, setVisibility] = useState<ResourceVisibility>(
    resource.visibility,
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([resourcesApi.getSharing(resource.id), usersApi.directory()])
      .then(([sharing, directory]) => {
        setVisibility(sharing.visibility);
        setSelected(new Set(sharing.sharedWith));
        setPeople(directory.users);
      })
      .catch((reason: unknown) =>
        setLoadError(
          reason instanceof ApiError
            ? reason.message
            : "Could not load sharing settings.",
        ),
      );
  }, [resource.id]);

  // You can't share with the owner (already has access) or with yourself.
  const candidates = useMemo(
    () =>
      (people ?? []).filter(
        (p) => p.id !== resource.ownerId && p.id !== me?.id,
      ),
    [people, resource.ownerId, me?.id],
  );
  const shown = candidates.filter((p) =>
    p.username.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const isPublic = visibility === "public";

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSave() {
    setBusy(true);
    setSaveError(null);
    try {
      const { resource: updated } = await resourcesApi.setSharing(
        resource.id,
        visibility,
        [...selected],
      );
      onSaved(updated);
    } catch (reason) {
      setSaveError(
        reason instanceof ApiError ? reason.message : "Something went wrong.",
      );
      setBusy(false);
    }
  }

  return (
    <Modal title="Share resource" onClose={onClose} locked={busy}>
      <p className="-mt-2 truncate text-sm text-slate-500">{resource.name}</p>

      {loadError ? (
        <>
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {loadError}
          </p>
          <div className="mt-6 flex justify-end">
            <button type="button" onClick={onClose} className={secondaryButton}>
              Close
            </button>
          </div>
        </>
      ) : !people ? (
        <p className="mt-4 text-sm text-slate-500">Loading…</p>
      ) : (
        <>
          <fieldset className="mt-4 space-y-2">
            <legend className="sr-only">Who can see this resource</legend>
            {ACCESS_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                  visibility === option.value
                    ? "border-indigo-500 bg-indigo-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="visibility"
                  value={option.value}
                  checked={visibility === option.value}
                  onChange={() => setVisibility(option.value)}
                  className="mt-1 accent-indigo-600"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-900">
                    {option.label}
                  </span>
                  <span className="block text-sm text-slate-500">
                    {option.hint}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-medium text-slate-700">
                Share with specific people
              </h3>
              <span className="text-xs text-slate-500">
                {selected.size} selected
              </span>
            </div>
            {isPublic && (
              <p className="mt-1 text-xs text-slate-500">
                Everyone can already see it. Your selection is kept if you
                switch back to private.
              </p>
            )}
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search users…"
              aria-label="Search users"
              disabled={isPublic}
              className={`${inputClass} disabled:opacity-60`}
            />
            <ul
              className={`mt-2 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 ${isPublic ? "opacity-60" : ""}`}
            >
              {shown.map((person) => (
                <li key={person.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={selected.has(person.id)}
                      onChange={() => toggle(person.id)}
                      disabled={isPublic}
                      className="accent-indigo-600"
                    />
                    {person.username}
                  </label>
                </li>
              ))}
              {shown.length === 0 && (
                <li className="px-3 py-3 text-sm text-slate-500">
                  {candidates.length === 0
                    ? "There is nobody else to share with yet."
                    : "No users match."}
                </li>
              )}
            </ul>
          </div>

          {saveError && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {saveError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              className={primaryButton}
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
