import { useState } from "react";
import { ApiError, resourcesApi } from "../lib/api";
import type { Resource } from "../lib/api";
import Modal from "./Modal";
import { dangerButton, secondaryButton } from "./ui";

export default function DeleteDialog({
  resource,
  onClose,
  onDeleted,
}: {
  resource: Resource;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setBusy(true);
    setError(null);
    try {
      await resourcesApi.remove(resource.id);
      onDeleted(resource.id);
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : "Something went wrong.",
      );
      setBusy(false);
    }
  }

  return (
    <Modal title="Delete resource" onClose={onClose} locked={busy}>
      <p className="text-sm text-slate-600">
        <span className="font-semibold text-slate-900">{resource.name}</span>{" "}
        will be permanently deleted
        {resource.isOwn ? "" : ` from ${resource.ownerName}'s resources`}, and
        nobody it was shared with will be able to see it any more. This cannot
        be undone.
      </p>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        {/* Focus starts on Cancel so Enter can't delete by accident. */}
        <button
          type="button"
          autoFocus
          onClick={onClose}
          disabled={busy}
          className={secondaryButton}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className={dangerButton}
        >
          {busy ? "Deleting…" : "Delete"}
        </button>
      </div>
    </Modal>
  );
}
