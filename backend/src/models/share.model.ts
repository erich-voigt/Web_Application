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
