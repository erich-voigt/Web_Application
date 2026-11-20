import { getUserFromToken } from "../models/auth.model.js";
export function extractToken(request) {
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer "))
        return undefined;
    return header.slice("Bearer ".length).trim() || undefined;
}
export async function requireAuth(request, response, next) {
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
    }
    catch (error) {
        next(error);
    }
}
export function requireRole(role) {
    return (request, response, next) => {
        if (request.user?.role !== role) {
            response
                .status(403)
                .json({ error: "You do not have permission to do this." });
            return;
        }
        next();
    };
}
