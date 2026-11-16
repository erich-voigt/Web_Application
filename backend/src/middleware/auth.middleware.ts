import type { NextFunction, Request, Response } from "express";
import { getUserFromToken } from "../models/auth.model.js";
import type { User, UserRole } from "../types/user.types.js";

export interface AuthenticatedRequest extends Request {
  user?: User;
  token?: string;
}

export function extractToken(request: Request): string | undefined {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) return undefined;
  return header.slice("Bearer ".length).trim() || undefined;
}

export async function requireAuth(
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(request);
    const user = token ? await getUserFromToken(token) : undefined;
    if (!token || !user) {
      response.status(401).json({ error: "You must be logged in." });
      return;
    }
    request.user = user;
    request.token = token;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(role: UserRole) {
  return (
    request: AuthenticatedRequest,
    response: Response,
    next: NextFunction,
  ): void => {
    if (request.user?.role !== role) {
      response
        .status(403)
        .json({ error: "You do not have permission to do this." });
      return;
    }
    next();
  };
}
