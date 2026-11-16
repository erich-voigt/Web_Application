import { randomUUID } from "node:crypto";
// In-memory sessions: token -> userId. Sessions are cleared when the server
// restarts, which is fine for a prototype (users simply log in again).
const sessions = new Map();
export function createSession(userId) {
    const token = randomUUID();
    sessions.set(token, userId);
    return token;
}
export function findSessionUserId(token) {
    return sessions.get(token);
}
export function deleteSession(token) {
    sessions.delete(token);
}
export function deleteSessionsForUser(userId) {
    for (const [token, id] of sessions) {
        if (id === userId)
            sessions.delete(token);
    }
}
