import { randomUUID } from "node:crypto";
import { readCollection, writeCollection } from "./jsonDatabase.model.js";
import { findAllShares } from "./share.model.js";
import { findAllUsers } from "./user.model.js";
export async function findAllResources() { return readCollection("resources"); }
export async function findResourceById(id) { return (await findAllResources()).find(r => r.id === id); }
export async function findResourcesByOwner(ownerId) { return (await findAllResources()).filter(r => r.ownerId === ownerId); }
export async function createResource(input) { const resources = await findAllResources(); const now = new Date().toISOString(); const resource = { id: randomUUID(), name: input.name, type: input.type, ownerId: input.ownerId, visibility: input.visibility ?? "private", path: input.path, createdAt: now, updatedAt: now }; resources.push(resource); await writeCollection("resources", resources); return resource; }
export async function updateResource(id, updates) { const resources = await findAllResources(); const index = resources.findIndex(r => r.id === id); if (index < 0)
    return undefined; const updated = { ...resources[index], ...updates, id, ownerId: resources[index].ownerId, updatedAt: new Date().toISOString() }; resources[index] = updated; await writeCollection("resources", resources); return updated; }
export async function deleteResource(id) { const resources = await findAllResources(); const remaining = resources.filter(r => r.id !== id); if (remaining.length === resources.length)
    return false; await writeCollection("resources", remaining); return true; }
/**
 * Every resource the given user is allowed to see, newest first.
 * Admins see everything; standard users see their own, public, and directly shared resources.
 */
export async function findResourcesVisibleTo(user) {
    const [resources, shares, users] = await Promise.all([findAllResources(), findAllShares(), findAllUsers()]);
    const sharedWithUser = new Set(shares.filter(s => s.sharedWith === user.id).map(s => s.resourceId));
    const names = new Map(users.map(u => [u.id, u.username]));
    return resources
        .filter(r => user.role === "admin" || r.ownerId === user.id || r.visibility === "public" || sharedWithUser.has(r.id))
        .map(({ path: _path, ...r }) => ({ ...r, ownerName: names.get(r.ownerId) ?? "Unknown user", isOwn: r.ownerId === user.id, isSharedWithMe: r.ownerId !== user.id && sharedWithUser.has(r.id) }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
