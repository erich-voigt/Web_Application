import type { Resource, ResourceType } from "./api";

export const RESOURCE_TABS: {
  type: ResourceType;
  label: string;
  badge: string;
}[] = [
  { type: "pdf", label: "PDFs", badge: "PDF" },
  { type: "slides", label: "Slides", badge: "PPT" },
  { type: "text", label: "Text Files", badge: "TXT" },
  { type: "video", label: "Videos", badge: "MP4" },
  { type: "3d-model", label: "3D Models", badge: "3D" },
];

export type AccessFilter = "all" | "own" | "public" | "shared";

export const ACCESS_FILTERS: { value: AccessFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "own", label: "My resources" },
  { value: "public", label: "Public" },
  { value: "shared", label: "Shared with me" },
];

export interface FilterState {
  access: AccessFilter;
  /** With access = "shared": only resources shared by this user (owner id). "" = anyone. */
  sharedBy: string;
  /** Admin only: only resources owned by this user (owner id). "" = anyone. */
  ownerId: string;
}

export const DEFAULT_FILTERS: FilterState = {
  access: "all",
  sharedBy: "",
  ownerId: "",
};

/** Applies the access/owner filters (but not the type tab). */
export function applyFilters(
  resources: Resource[],
  filters: FilterState,
): Resource[] {
  return resources.filter((r) => {
    if (filters.access === "own" && !r.isOwn) return false;
    if (filters.access === "public" && r.visibility !== "public") return false;
    if (filters.access === "shared") {
      if (!r.isSharedWithMe) return false;
      if (filters.sharedBy && r.ownerId !== filters.sharedBy) return false;
    }
    if (filters.ownerId && r.ownerId !== filters.ownerId) return false;
    return true;
  });
}

export function countByType(
  resources: Resource[],
): Record<ResourceType, number> {
  const counts: Record<ResourceType, number> = {
    pdf: 0,
    slides: 0,
    text: 0,
    video: 0,
    "3d-model": 0,
  };
  for (const r of resources) counts[r.type] += 1;
  return counts;
}

export interface Person {
  id: string;
  name: string;
}

function distinctOwners(resources: Resource[]): Person[] {
  const people = new Map<string, string>();
  for (const r of resources) people.set(r.ownerId, r.ownerName);
  return [...people]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Users who have shared something with the viewer (for the "shared by" filter). */
export function sharers(resources: Resource[]): Person[] {
  return distinctOwners(resources.filter((r) => r.isSharedWithMe));
}

/** All resource owners (for the admin "owner" filter). */
export function owners(resources: Resource[]): Person[] {
  return distinctOwners(resources);
}
