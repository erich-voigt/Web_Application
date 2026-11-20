import { randomUUID } from "node:crypto";
import { readCollection, writeCollection } from "./jsonDatabase.model.js";
import type {
  Resource,
  ResourceType,
  ResourceView,
  ResourceVisibility,
} from "../types/resource.types.js";
import type { User } from "../types/user.types.js";
import {
  deleteSharesForResource,
  findAllShares,
  findSharesForResource,
} from "./share.model.js";
import { removeFile } from "./storage.model.js";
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

export type ResourceAccess = "manage" | "view" | "none";

/** What the user may do with a resource: admins and owners manage it; others only view public or shared ones. */
export async function getAccess(
  user: User,
  resource: Resource,
): Promise<ResourceAccess> {
  if (user.role === "admin" || resource.ownerId === user.id) return "manage";
  if (resource.visibility === "public") return "view";
  const shares = await findSharesForResource(resource.id);
  return shares.some((s) => s.sharedWith === user.id) ? "view" : "none";
}

interface ViewContext {
  sharedWithUser: Set<string>;
  names: Map<string, string>;
}

async function loadViewContext(user: User): Promise<ViewContext> {
  const [shares, users] = await Promise.all([findAllShares(), findAllUsers()]);
  return {
    sharedWithUser: new Set(
      shares.filter((s) => s.sharedWith === user.id).map((s) => s.resourceId),
    ),
    names: new Map(users.map((u) => [u.id, u.username])),
  };
}

function toResourceView(
  resource: Resource,
  user: User,
  { sharedWithUser, names }: ViewContext,
): ResourceView {
  const { path: _path, ...rest } = resource;
  const isOwn = resource.ownerId === user.id;
  return {
    ...rest,
    ownerName: names.get(resource.ownerId) ?? "Unknown user",
    isOwn,
    isSharedWithMe: !isOwn && sharedWithUser.has(resource.id),
    canManage: isOwn || user.role === "admin",
  };
}

/** One resource as the given user sees it. The caller must already have checked access. */
export async function toViewFor(
  user: User,
  resource: Resource,
): Promise<ResourceView> {
  return toResourceView(resource, user, await loadViewContext(user));
}

/**
 * Every resource the given user is allowed to see, newest first.
 * Admins see everything; standard users see their own, public, and directly shared resources.
 */
export async function findResourcesVisibleTo(
  user: User,
): Promise<ResourceView[]> {
  const [resources, context] = await Promise.all([
    findAllResources(),
    loadViewContext(user),
  ]);
  return resources
    .filter(
      (r) =>
        user.role === "admin" ||
        r.ownerId === user.id ||
        r.visibility === "public" ||
        context.sharedWithUser.has(r.id),
    )
    .map((r) => toResourceView(r, user, context))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Deletes the resource, its shares and its stored file. */
export async function deleteResourceAndData(resource: Resource): Promise<void> {
  await deleteResource(resource.id);
  await deleteSharesForResource(resource.id);
  await removeFile(resource.path);
}
