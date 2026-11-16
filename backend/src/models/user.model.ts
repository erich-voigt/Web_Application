import { randomUUID } from "node:crypto";
import { readCollection, writeCollection } from "./jsonDatabase.model.js";
import type { User, UserRole } from "../types/user.types.js";
export type CreateUserInput = Pick<
  User,
  "username" | "email" | "password" | "role"
> &
  Partial<Pick<User, "approved">>;
export type UpdateUserInput = Partial<
  Pick<User, "username" | "email" | "password" | "role" | "approved">
>;
export async function findAllUsers(): Promise<User[]> {
  return readCollection<User>("users");
}
export async function findUserById(id: string): Promise<User | undefined> {
  return (await findAllUsers()).find((u) => u.id === id);
}
export async function findUserByEmail(
  email: string,
): Promise<User | undefined> {
  return (await findAllUsers()).find(
    (u) => u.email.toLowerCase() === email.toLowerCase(),
  );
}
export async function createUser(input: CreateUserInput): Promise<User> {
  const users = await findAllUsers();
  if (users.some((u) => u.email.toLowerCase() === input.email.toLowerCase()))
    throw new Error("A user with this email already exists.");
  if (
    users.some((u) => u.username.toLowerCase() === input.username.toLowerCase())
  )
    throw new Error("A user with this username already exists.");
  const now = new Date().toISOString();
  const user: User = {
    id: randomUUID(),
    username: input.username,
    email: input.email,
    password: input.password,
    role: input.role as UserRole,
    approved: input.approved ?? input.role === "admin",
    createdAt: now,
    updatedAt: now,
  };
  users.push(user);
  await writeCollection("users", users);
  return user;
}
export async function updateUser(
  id: string,
  updates: UpdateUserInput,
): Promise<User | undefined> {
  const users = await findAllUsers();
  const index = users.findIndex((u) => u.id === id);
  if (index < 0) return undefined;
  const updated: User = {
    ...users[index],
    ...updates,
    id,
    updatedAt: new Date().toISOString(),
  };
  if (
    users.some(
      (u, i) =>
        i !== index && u.email.toLowerCase() === updated.email.toLowerCase(),
    )
  )
    throw new Error("A user with this email already exists.");
  if (
    users.some(
      (u, i) =>
        i !== index &&
        u.username.toLowerCase() === updated.username.toLowerCase(),
    )
  )
    throw new Error("A user with this username already exists.");
  users[index] = updated;
  await writeCollection("users", users);
  return updated;
}
export async function deleteUser(id: string): Promise<boolean> {
  const users = await findAllUsers();
  const remaining = users.filter((u) => u.id !== id);
  if (remaining.length === users.length) return false;
  await writeCollection("users", remaining);
  return true;
}

export async function findPendingUsers(): Promise<User[]> {
  return (await findAllUsers()).filter((u) => !u.approved);
}
/** Approves a pending account. Returns undefined if the user doesn't exist. Idempotent for already-approved users. */
export async function approveUser(id: string): Promise<User | undefined> {
  const user = await findUserById(id);
  if (!user) return undefined;
  return user.approved ? user : updateUser(id, { approved: true });
}
export type RejectResult = "deleted" | "not_found" | "already_approved";
/** Rejecting deletes the pending registration. Approved users are never removed by this. */
export async function rejectPendingUser(id: string): Promise<RejectResult> {
  const user = await findUserById(id);
  if (!user) return "not_found";
  if (user.approved) return "already_approved";
  await deleteUser(id);
  return "deleted";
}

export async function findApprovedUsers(): Promise<User[]> {
  return (await findAllUsers()).filter((u) => u.approved);
}
