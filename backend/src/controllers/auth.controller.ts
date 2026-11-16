import type { Request, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { login, logout, register, toPublicUser } from "../models/auth.model.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function loginUser(
  request: Request,
  response: Response,
): Promise<void> {
  const email = text(request.body?.email);
  const password =
    typeof request.body?.password === "string" ? request.body.password : "";
  if (!email || !password) {
    response.status(400).json({ error: "Email and password are required." });
    return;
  }

  const result = await login({ email, password });
  if (!result.ok) {
    if (result.reason === "pending_approval") {
      response.status(403).json({
        code: "PENDING_APPROVAL",
        error: "Your account is waiting for administrator approval.",
      });
    } else {
      response.status(401).json({ error: "Incorrect email or password." });
    }
    return;
  }
  response.json({ token: result.token, user: result.user });
}

export async function registerUser(
  request: Request,
  response: Response,
): Promise<void> {
  const username = text(request.body?.username);
  const email = text(request.body?.email);
  const password =
    typeof request.body?.password === "string" ? request.body.password : "";

  if (!username || !email || !password) {
    response
      .status(400)
      .json({ error: "Username, email and password are required." });
    return;
  }
  if (!EMAIL_PATTERN.test(email)) {
    response.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  if (password.length < 6) {
    response
      .status(400)
      .json({ error: "Password must be at least 6 characters." });
    return;
  }

  try {
    const user = await register({ username, email, password });
    response.status(201).json({
      user,
      message:
        "Account created. An administrator must approve it before you can log in.",
    });
  } catch (error) {
    // The user model throws a readable message for duplicate email/username.
    response
      .status(409)
      .json({
        error:
          error instanceof Error ? error.message : "Could not create account.",
      });
  }
}

export function logoutUser(
  request: AuthenticatedRequest,
  response: Response,
): void {
  if (request.token) logout(request.token);
  response.status(204).end();
}

export function getCurrentUser(
  request: AuthenticatedRequest,
  response: Response,
): void {
  response.json({ user: toPublicUser(request.user!) });
}
