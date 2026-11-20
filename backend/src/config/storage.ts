import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ResourceType } from "../types/resource.types.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

/**
 * Mock file storage. Uploaded files are written here instead of to the FTP
 * server described in the design document; only the stored path goes in the
 * database, so switching to FTP later only touches storage.model.ts.
 */
export const uploadsDirectory = path.resolve(currentDirectory, "../../uploads");

/** Prefix of the logical path saved in the database for each uploaded file. */
export const STORED_PATH_PREFIX = "/mock/uploads/";

export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

/** Which file extensions belong to which resource type. Keep in sync with the frontend (lib/fileTypes.ts). */
export const EXTENSIONS_BY_TYPE: Record<ResourceType, string[]> = {
  pdf: ["pdf"],
  slides: ["ppt", "pptx", "odp", "key"],
  text: ["txt", "md", "rtf", "csv", "log"],
  video: ["mp4", "mov", "webm", "mkv", "avi"],
  "3d-model": ["glb", "gltf", "obj", "stl", "fbx"],
};

export function detectResourceType(fileName: string): ResourceType | undefined {
  const extension = path.extname(fileName).slice(1).toLowerCase();
  if (!extension) return undefined;
  for (const [type, extensions] of Object.entries(EXTENSIONS_BY_TYPE)) {
    if (extensions.includes(extension)) return type as ResourceType;
  }
  return undefined;
}

export const allowedExtensions = Object.values(EXTENSIONS_BY_TYPE).flat();
