import { randomUUID } from "node:crypto";
import { readCollection, writeCollection } from "./jsonDatabase.model.js";
export async function findAllShares() {
    return readCollection("shares");
}
export async function findSharesForResource(resourceId) {
    return (await findAllShares()).filter((s) => s.resourceId === resourceId);
}
export async function findSharesForUser(userId) {
    return (await findAllShares()).filter((s) => s.sharedWith === userId);
}
export async function createShare(resourceId, sharedWith) {
    const shares = await findAllShares();
    if (shares.some((s) => s.resourceId === resourceId && s.sharedWith === sharedWith))
        throw new Error("This resource is already shared with this user.");
    const share = {
        id: randomUUID(),
        resourceId,
        sharedWith,
        createdAt: new Date().toISOString(),
    };
    shares.push(share);
    await writeCollection("shares", shares);
    return share;
}
export async function deleteShare(id) {
    const shares = await findAllShares();
    const remaining = shares.filter((s) => s.id !== id);
    if (remaining.length === shares.length)
        return false;
    await writeCollection("shares", remaining);
    return true;
}
export async function deleteSharesForResource(resourceId) {
    const shares = await findAllShares();
    const remaining = shares.filter((s) => s.resourceId !== resourceId);
    if (remaining.length !== shares.length)
        await writeCollection("shares", remaining);
}
/**
 * Makes the resource shared with exactly the given users: keeps existing
 * shares for users still in the list, adds new ones, removes the rest.
 */
export async function replaceSharesForResource(resourceId, userIds) {
    const shares = await findAllShares();
    const wanted = new Set(userIds);
    const others = shares.filter((s) => s.resourceId !== resourceId);
    const current = shares.filter((s) => s.resourceId === resourceId);
    const kept = current.filter((s) => wanted.has(s.sharedWith));
    const keptUserIds = new Set(kept.map((s) => s.sharedWith));
    const now = new Date().toISOString();
    const added = [...wanted]
        .filter((userId) => !keptUserIds.has(userId))
        .map((sharedWith) => ({
        id: randomUUID(),
        resourceId,
        sharedWith,
        createdAt: now,
    }));
    await writeCollection("shares", [...others, ...kept, ...added]);
    return [...kept, ...added];
}
