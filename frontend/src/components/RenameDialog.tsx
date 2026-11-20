import { useState } from "react";
import type { FormEvent } from "react";
import { ApiError, resourcesApi } from "../lib/api";
import type { Resource } from "../lib/api";
import { inputClass } from "./AuthCard";
import Modal from "./Modal";
import { primaryButton, secondaryButton } from "./ui";

export default function RenameDialog({
  resource,
  onClose,
  onRenamed,
}: {
  resource: Resource;
  onClose: () => void;
  onRenamed: (resource: Resource) => void;
}) {
  const [name, setName] = useState(resource.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim();
  const canSave = !busy && trimmed !== "" && trimmed !== resource.name;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setError(null);
    try {
      const { resource: updated } = await resourcesApi.rename(
        resource.id,
        trimmed,
      );
      onRenamed(updated);
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : "Something went wrong.",
      );
      setBusy(false);
    }
  }

  return (
    <Modal title="Rename resource" onClose={onClose} locked={busy}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm font-medium text-slate-700">
          Name
          <input
            type="text"
            autoFocus
            required
            maxLength={150}
            value={name}
            onChange={(e) => setName(e.target.value)}
            // Select the name without its extension, so typing keeps ".pdf" etc.
            onFocus={(e) => {
              const dot = e.currentTarget.value.lastIndexOf(".");
              e.currentTarget.setSelectionRange(
                0,
                dot > 0 ? dot : e.currentTarget.value.length,
              );
            }}
            className={inputClass}
          />
        </label>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={secondaryButton}
          >
            Cancel
          </button>
          <button type="submit" disabled={!canSave} className={primaryButton}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
