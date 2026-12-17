import { once } from "node:events";
import { pipeline } from "node:stream";
import type { Response } from "express";
import { contentTypeFor } from "../config/mimeTypes.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { findResourceById, getAccess } from "../models/resource.model.js";
import { createFileStream, getFileInfo } from "../models/storage.model.js";

interface ByteRange {
  start: number;
  end: number;
}

/**
 * Reads a `Range: bytes=...` header for a file of `size` bytes.
 * - a ByteRange for a valid single range (end is inclusive and clamped to the file),
 * - "unsatisfiable" if it starts past the end of the file (answer 416),
 * - undefined if there is no usable range (absent, malformed, or multiple
 *   ranges): the caller then sends the whole file, which the HTTP spec allows.
 */
export function parseRange(
  header: string | undefined,
  size: number,
): ByteRange | "unsatisfiable" | undefined {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? "");
  if (!match) return undefined;
  const [, first, last] = match;

  if (first === "") {
    // Suffix range "bytes=-N": the last N bytes.
    const length = Number(last);
    if (last === "") return undefined;
    if (length === 0 || size === 0) return "unsatisfiable";
    return { start: Math.max(size - length, 0), end: size - 1 };
  }

  const start = Number(first);
  if (last !== "" && Number(last) < start) return undefined; // invalid spec: ignore
  if (start >= size) return "unsatisfiable";
  const end = last === "" ? size - 1 : Math.min(Number(last), size - 1);
  return { start, end };
}

/** Content-Disposition value with an ASCII fallback plus the UTF-8 name (RFC 6266 / 8187). */
export function contentDisposition(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]|["\\%]/g, "_");
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

/**
 * GET /api/resources/:id/download
 *
 * Sends the stored file as an attachment. Intended for any HTTP client, not
 * only this app's frontend: it needs a bearer token, supports byte ranges
 * (resume, partial reads, video seeking) and answers HEAD for metadata only.
 */
export async function downloadResource(
  request: AuthenticatedRequest,
  response: Response,
): Promise<void> {
  const resource = await findResourceById(String(request.params.id));
  const access = resource
    ? await getAccess(request.user!, resource)
    : ("none" as const);
  // Resources the user cannot see answer 404, so their existence is not revealed.
  if (!resource || access === "none") {
    response.status(404).json({ error: "Resource not found." });
    return;
  }

  const file = await getFileInfo(resource.path);
  if (!file) {
    response.status(404).json({
      code: "FILE_MISSING",
      error: "The file for this resource is not available in storage.",
    });
    return;
  }

  const range = parseRange(request.headers.range, file.size);
  if (range === "unsatisfiable") {
    response.setHeader("Content-Range", `bytes */${file.size}`);
    response
      .status(416)
      .json({ error: "The requested range cannot be satisfied." });
    return;
  }
  const start = range?.start ?? 0;
  const end = range?.end ?? file.size - 1;

  // Open first, so a file that vanished since stat() is still a clean 404.
  const stream = createFileStream(resource.path, { start, end });
  try {
    await once(stream, "open");
  } catch {
    stream.destroy();
    response.status(404).json({
      code: "FILE_MISSING",
      error: "The file for this resource is not available in storage.",
    });
    return;
  }

  response.status(range ? 206 : 200);
  response.setHeader("Content-Type", contentTypeFor(resource.name));
  response.setHeader("Content-Length", end - start + 1);
  response.setHeader("Content-Disposition", contentDisposition(resource.name));
  response.setHeader("Accept-Ranges", "bytes");
  response.setHeader("Last-Modified", file.modifiedAt.toUTCString());
  // The response depends on who is asking: never let a shared cache keep it.
  response.setHeader("Cache-Control", "private, no-cache");
  response.setHeader("X-Content-Type-Options", "nosniff");
  if (range)
    response.setHeader("Content-Range", `bytes ${start}-${end}/${file.size}`);

  if (request.method === "HEAD") {
    stream.destroy();
    response.end();
    return;
  }
  // pipeline() also closes the file if the client disconnects mid-download.
  pipeline(stream, response, (error) => {
    if (error) response.destroy();
  });
}
