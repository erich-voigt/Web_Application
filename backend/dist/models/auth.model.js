import { createUser, findUserByEmail, findUserById } from "./user.model.js";
import { createSession, deleteSession, findSessionUserId, } from "./session.model.js";
export function toPublicUser(user) {
    const { password: _password, ...publicUser } = user;
    return publicUser;
}
// NOTE: passwords are stored and compared in plaintext on purpose (prototype only).
export async function login({ email, password, }) {
    const user = await findUserByEmail(email);
    if (!user || user.password !== password)
        return { ok: false, reason: "invalid_credentials" };
    if (!user.approved)
        return { ok: false, reason: "pending_approval" };
    return { ok: true, token: createSession(user.id), user: toPublicUser(user) };
}
export function logout(token) {
    deleteSession(token);
}
/** Resolves a session token to its user; undefined if the session or user is gone/unapproved. */
export async function getUserFromToken(token) {
    const userId = findSessionUserId(token);
    if (!userId)
        return undefined;
    const user = await findUserById(userId);
    if (!user || !user.approved)
        return undefined;
    return user;
}
/** Self-registration: always a standard user, pending admin approval. */
export async function register(input) {
    const user = await createUser({
        username: input.username,
        email: input.email,
        password: input.password,
        role: "user",
        approved: false,
    });
    return toPublicUser(user);
}
