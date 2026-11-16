import type { User } from "./user.types.js";

/** A user as sent to the client: never includes the password. */
export type PublicUser = Omit<User, "password">;

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
}

export type LoginResult =
  | { ok: true; token: string; user: PublicUser }
  | { ok: false; reason: "invalid_credentials" | "pending_approval" };
