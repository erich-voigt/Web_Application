import { randomUUID } from "node:crypto";
import { readCollection, writeCollection } from "./jsonDatabase.model.js";
import type { Share } from "../types/share.types.js";
export async function findAllShares(): Promise<Share[]> {
  return readCollection<Share>("shares");
}
export async function findSharesForResource(
  resourceId: string,
): Promise<Share[]> {
  return (await findAllShares()).filter((s) => s.resourceId === resourceId);
}
export async function findSharesForUser(userId: string): Promise<Share[]> {
  return (await findAllShares()).filter((s) => s.sharedWith === userId);
}
export async function createShare(
  resourceId: string,
  sharedWith: string,
): Promise<Share> {
  const shares = await findAllShares();
  if (
    shares.some(
      (s) => s.resourceId === resourceId && s.sharedWith === sharedWith,
    )
  )
    throw new Error("This resource is already shared with this user.");
  const share: Share = {
    id: randomUUID(),
    resourceId,
    sharedWith,
    createdAt: new Date().toISOString(),
  };
  shares.push(share);
  await writeCollection("shares", shares);
  return share;
}
export async function deleteShare(id: string): Promise<boolean> {
  const shares = await findAllShares();
  const remaining = shares.filter((s) => s.id !== id);
  if (remaining.length === shares.length) return false;
  await writeCollection("shares", remaining);
  return true;
}

export async function deleteSharesForResource(
  resourceId: string,
): Promise<void> {
  const shares = await findAllShares();
  const remaining = shares.filter((s) => s.resourceId !== resourceId);
  if (remaining.length !== shares.length)
    await writeCollection("shares", remaining);
}

/**
 * Makes the resource shared with exactly the given users: keeps existing
 * shares for users still in the list, adds new ones, removes the rest.
 */
export async function replaceSharesForResource(
  resourceId: string,
  userIds: string[],
): Promise<Share[]> {
  const shares = await findAllShares();
  const wanted = new Set(userIds);
  const others = shares.filter((s) => s.resourceId !== resourceId);
  const current = shares.filter((s) => s.resourceId === resourceId);
  const kept = current.filter((s) => wanted.has(s.sharedWith));
  const keptUserIds = new Set(kept.map((s) => s.sharedWith));
  const now = new Date().toISOString();
  const added: Share[] = [...wanted]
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
