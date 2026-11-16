import { randomUUID } from "node:crypto";
import { readCollection, writeCollection } from "./jsonDatabase.model.js";
import type {
  Resource,
  ResourceType,
  ResourceView,
  ResourceVisibility,
} from "../types/resource.types.js";
import type { User } from "../types/user.types.js";
import { findAllShares } from "./share.model.js";
import { findAllUsers } from "./user.model.js";
export interface CreateResourceInput {
  name: string;
  type: ResourceType;
  ownerId: string;
  visibility?: ResourceVisibility;
  path: string;
}
export type UpdateResourceInput = Partial<
  Pick<Resource, "name" | "type" | "visibility" | "path">
>;
export async function findAllResources(): Promise<Resource[]> {
  return readCollection<Resource>("resources");
}
export async function findResourceById(
  id: string,
): Promise<Resource | undefined> {
  return (await findAllResources()).find((r) => r.id === id);
}
export async function findResourcesByOwner(
  ownerId: string,
): Promise<Resource[]> {
  return (await findAllResources()).filter((r) => r.ownerId === ownerId);
}
export async function createResource(
  input: CreateResourceInput,
): Promise<Resource> {
  const resources = await findAllResources();
  const now = new Date().toISOString();
  const resource: Resource = {
    id: randomUUID(),
    name: input.name,
    type: input.type,
    ownerId: input.ownerId,
    visibility: input.visibility ?? "private",
    path: input.path,
    createdAt: now,
    updatedAt: now,
  };
  resources.push(resource);
  await writeCollection("resources", resources);
  return resource;
}
export async function updateResource(
  id: string,
  updates: UpdateResourceInput,
): Promise<Resource | undefined> {
  const resources = await findAllResources();
  const index = resources.findIndex((r) => r.id === id);
  if (index < 0) return undefined;
  const updated: Resource = {
    ...resources[index],
    ...updates,
    id,
    ownerId: resources[index].ownerId,
    updatedAt: new Date().toISOString(),
  };
  resources[index] = updated;
  await writeCollection("resources", resources);
  return updated;
}
export async function deleteResource(id: string): Promise<boolean> {
  const resources = await findAllResources();
  const remaining = resources.filter((r) => r.id !== id);
  if (remaining.length === resources.length) return false;
  await writeCollection("resources", remaining);
  return true;
}

/**
 * Every resource the given user is allowed to see, newest first.
 * Admins see everything; standard users see their own, public, and directly shared resources.
 */
export async function findResourcesVisibleTo(
  user: User,
): Promise<ResourceView[]> {
  const [resources, shares, users] = await Promise.all([
    findAllResources(),
    findAllShares(),
    findAllUsers(),
  ]);
  const sharedWithUser = new Set(
    shares.filter((s) => s.sharedWith === user.id).map((s) => s.resourceId),
  );
  const names = new Map(users.map((u) => [u.id, u.username]));
  return resources
    .filter(
      (r) =>
        user.role === "admin" ||
        r.ownerId === user.id ||
        r.visibility === "public" ||
        sharedWithUser.has(r.id),
    )
    .map(({ path: _path, ...r }): ResourceView => ({
      ...r,
      ownerName: names.get(r.ownerId) ?? "Unknown user",
      isOwn: r.ownerId === user.id,
      isSharedWithMe: r.ownerId !== user.id && sharedWithUser.has(r.id),
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
