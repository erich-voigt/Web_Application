import type { Request, Response } from "express";
import { toPublicUser } from "../models/auth.model.js";
import {
  approveUser,
  findApprovedUsers,
  findPendingUsers,
  rejectPendingUser,
} from "../models/user.model.js";

export async function listUsers(
  _request: Request,
  response: Response,
): Promise<void> {
  const users = await findApprovedUsers();
  response.json({
    users: users
      .map(toPublicUser)
      .sort((a, b) => a.username.localeCompare(b.username)),
  });
}

/** Minimal user list for the share dialog: ids and usernames only, never emails. */
export async function listDirectory(
  _request: Request,
  response: Response,
): Promise<void> {
  const users = await findApprovedUsers();
  response.json({
    users: users
      .map(({ id, username }) => ({ id, username }))
      .sort((a, b) => a.username.localeCompare(b.username)),
  });
}

export async function listPendingUsers(
  _request: Request,
  response: Response,
): Promise<void> {
  const users = await findPendingUsers();
  response.json({ users: users.map(toPublicUser) });
}

export async function approveUserAccount(
  request: Request,
  response: Response,
): Promise<void> {
  const user = await approveUser(String(request.params.id));
  if (!user) {
    response.status(404).json({ error: "User not found." });
    return;
  }
  response.json({ user: toPublicUser(user) });
}

export async function rejectUserAccount(
  request: Request,
  response: Response,
): Promise<void> {
  const result = await rejectPendingUser(String(request.params.id));
  if (result === "not_found") {
    response.status(404).json({ error: "User not found." });
  } else if (result === "already_approved") {
    response
      .status(409)
      .json({
        error: "This account is already approved and cannot be rejected.",
      });
  } else {
    response.status(204).end();
  }
}
