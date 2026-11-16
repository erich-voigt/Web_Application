import { randomUUID } from "node:crypto";
import { readCollection, writeCollection } from "./jsonDatabase.model.js";
export async function findAllShares() { return readCollection("shares"); }
export async function findSharesForResource(resourceId) { return (await findAllShares()).filter(s => s.resourceId === resourceId); }
export async function findSharesForUser(userId) { return (await findAllShares()).filter(s => s.sharedWith === userId); }
export async function createShare(resourceId, sharedWith) { const shares = await findAllShares(); if (shares.some(s => s.resourceId === resourceId && s.sharedWith === sharedWith))
    throw new Error("This resource is already shared with this user."); const share = { id: randomUUID(), resourceId, sharedWith, createdAt: new Date().toISOString() }; shares.push(share); await writeCollection("shares", shares); return share; }
export async function deleteShare(id) { const shares = await findAllShares(); const remaining = shares.filter(s => s.id !== id); if (remaining.length === shares.length)
    return false; await writeCollection("shares", remaining); return true; }
