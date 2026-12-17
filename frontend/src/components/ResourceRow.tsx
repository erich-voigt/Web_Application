import type { Resource } from "../lib/api";
import {
  dangerOutlineButtonSmall,
  primaryButtonSmall,
  secondaryButtonSmall,
} from "./ui";

/** One resource in the list. Selecting it reveals its management actions. */
export default function ResourceRow({
  resource,
  badge,
  showOwnerAlways,
  selected,
  downloading,
  onSelect,
  onDownload,
  onRename,
  onShare,
  onDelete,
}: {
  resource: Resource;
  badge: string;
  showOwnerAlways: boolean;
  selected: boolean;
  downloading: boolean;
  onSelect: () => void;
  onDownload: () => void;
  onRename: () => void;
  onShare: () => void;
  onDelete: () => void;
}) {
  const isPublic = resource.visibility === "public";
  return (
    <li
      className={`border-l-4 transition ${selected ? "border-indigo-600 bg-indigo-50/40" : "border-transparent"}`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-expanded={selected}
        className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-300"
      >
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
      </button>

      {selected && (
        <div className="flex flex-wrap items-center gap-2 border-t border-indigo-100 px-5 py-3 sm:pl-[4.75rem]">
          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className={primaryButtonSmall}
          >
            {downloading ? "Downloading…" : "Download"}
          </button>
          {resource.canManage ? (
            <>
              <button
                type="button"
                onClick={onRename}
                className={secondaryButtonSmall}
              >
                Rename
              </button>
              <button
                type="button"
                onClick={onShare}
                className={secondaryButtonSmall}
              >
                Share
              </button>
              <button
                type="button"
                onClick={onDelete}
                className={dangerOutlineButtonSmall}
              >
                Delete
              </button>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              Only {resource.ownerName} or an administrator can rename, share or
              delete this resource.
            </p>
          )}
        </div>
      )}
    </li>
  );
}
