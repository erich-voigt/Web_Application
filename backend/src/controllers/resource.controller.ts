import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import {
  MAX_UPLOAD_BYTES,
  allowedExtensions,
  detectResourceType,
} from "../config/storage.js";
import {
  createResource,
  deleteResourceAndData,
  findResourceById,
  findResourcesVisibleTo,
  getAccess,
  toViewFor,
  updateResource,
} from "../models/resource.model.js";
import {
  findSharesForResource,
  replaceSharesForResource,
} from "../models/share.model.js";
import { saveFile } from "../models/storage.model.js";
import { findApprovedUsers } from "../models/user.model.js";
import type { Resource } from "../types/resource.types.js";

const MAX_NAME_LENGTH = 150;

/** Trims a user-supplied file name: no folders, no control characters. */
function cleanName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .split(/[\\/]/)
    .pop()!
    .trim();
}

/**
 * Loads a resource the user is allowed to manage, or sends the right error.
 * Resources the user cannot see at all answer 404 so their existence is not revealed.
 */
async function loadManageable(
  request: AuthenticatedRequest,
  response: Response,
): Promise<Resource | undefined> {
  const resource = await findResourceById(String(request.params.id));
  const access = resource
    ? await getAccess(request.user!, resource)
    : ("none" as const);
  if (!resource || access === "none") {
    response.status(404).json({ error: "Resource not found." });
    return undefined;
  }
  if (access !== "manage") {
    response
      .status(403)
      .json({ error: "Only the owner or an administrator can do this." });
    return undefined;
  }
  return resource;
}

/** Lists every resource the logged-in user may see. Filtering/tabs are done in the client. */
export async function listResources(
  request: AuthenticatedRequest,
  response: Response,
): Promise<void> {
  const resources = await findResourcesVisibleTo(request.user!);
  response.json({ resources });
}

/** Upload: the raw file is the request body, the file name is the `name` query parameter. */
export async function uploadResource(
  request: AuthenticatedRequest,
  response: Response,
): Promise<void> {
  const name = cleanName(request.query.name);
  if (!name) {
    response.status(400).json({ error: "A file name is required." });
    return;
  }
  if (name.length > MAX_NAME_LENGTH) {
    response.status(400).json({
      error: `File names can be at most ${MAX_NAME_LENGTH} characters.`,
    });
    return;
  }
  const type = detectResourceType(name);
  if (!type) {
    response.status(400).json({
      error: `Unsupported file type. Allowed: ${allowedExtensions.map((e) => `.${e}`).join(", ")}.`,
    });
    return;
  }
  const content: unknown = request.body;
  if (!Buffer.isBuffer(content) || content.length === 0) {
    response.status(400).json({ error: "The file is empty or was not sent." });
    return;
  }
  if (content.length > MAX_UPLOAD_BYTES) {
    response.status(413).json({ error: "The file is too large." });
    return;
  }

  const storedPath = await saveFile(name, content);
  // Uploaded resources are private and not shared with anyone by default.
  const resource = await createResource({
    name,
    type,
    ownerId: request.user!.id,
    visibility: "private",
    path: storedPath,
  });
  response
    .status(201)
    .json({ resource: await toViewFor(request.user!, resource) });
}

export async function renameResource(
  request: AuthenticatedRequest,
  response: Response,
): Promise<void> {
  const resource = await loadManageable(request, response);
  if (!resource) return;
  const name = cleanName(request.body?.name);
  if (!name) {
    response.status(400).json({ error: "The name cannot be empty." });
    return;
  }
  if (name.length > MAX_NAME_LENGTH) {
    response.status(400).json({
      error: `Names can be at most ${MAX_NAME_LENGTH} characters.`,
    });
    return;
  }
  const updated = await updateResource(resource.id, { name });
  response.json({ resource: await toViewFor(request.user!, updated!) });
}

export async function removeResource(
  request: AuthenticatedRequest,
  response: Response,
): Promise<void> {
  const resource = await loadManageable(request, response);
  if (!resource) return;
  await deleteResourceAndData(resource);
  response.status(204).end();
}

export async function getSharing(
  request: AuthenticatedRequest,
  response: Response,
): Promise<void> {
  const resource = await loadManageable(request, response);
  if (!resource) return;
  const shares = await findSharesForResource(resource.id);
  response.json({
    visibility: resource.visibility,
    sharedWith: shares.map((s) => s.sharedWith),
  });
}

/** Sets who can see a resource: public or private, plus the exact list of users it is shared with. */
export async function updateSharing(
  request: AuthenticatedRequest,
  response: Response,
): Promise<void> {
  const resource = await loadManageable(request, response);
  if (!resource) return;

  const { visibility, sharedWith } = request.body ?? {};
  if (visibility !== "private" && visibility !== "public") {
    response
      .status(400)
      .json({ error: 'Visibility must be "private" or "public".' });
    return;
  }
  if (
    !Array.isArray(sharedWith) ||
    !sharedWith.every((id) => typeof id === "string")
  ) {
    response.status(400).json({ error: "sharedWith must be a list of users." });
    return;
  }

  // Only approved users can be shared with; the owner already has access.
  const approvedIds = new Set((await findApprovedUsers()).map((u) => u.id));
  const wanted = [...new Set<string>(sharedWith)].filter(
    (id) => id !== resource.ownerId,
  );
  if (wanted.some((id) => !approvedIds.has(id))) {
    response.status(400).json({ error: "One or more users do not exist." });
    return;
  }

  const updated = await updateResource(resource.id, { visibility });
  const shares = await replaceSharesForResource(resource.id, wanted);
  response.json({
    resource: await toViewFor(request.user!, updated!),
    sharedWith: shares.map((s) => s.sharedWith),
  });
}
