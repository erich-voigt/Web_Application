import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import type { ReadStream } from "node:fs";
import { mkdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { STORED_PATH_PREFIX, uploadsDirectory } from "../config/storage.js";

/**
 * Turns a path saved in the database into a file inside the uploads folder.
 * basename() prevents a crafted path from reaching outside that folder.
 */
function resolveStoredPath(storedPath: string): string | undefined {
  if (!storedPath.startsWith(STORED_PATH_PREFIX)) return undefined;
  return path.join(uploadsDirectory, path.basename(storedPath));
}

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

/** Writes an uploaded file to the mock storage and returns the path to save in the database. */
export async function saveFile(
  fileName: string,
  content: Buffer,
): Promise<string> {
  // The original name is only cosmetic here; a random id keeps stored names unique and safe.
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storedName = `${randomUUID()}-${safeName}`;
  await mkdir(uploadsDirectory, { recursive: true });
  await writeFile(path.join(uploadsDirectory, storedName), content);
  return `${STORED_PATH_PREFIX}${storedName}`;
}

/** Removes a stored file. Missing files (e.g. the seed data) are ignored. */
export async function removeFile(storedPath: string): Promise<void> {
  const filePath = resolveStoredPath(storedPath);
  if (!filePath) return;
  try {
    await unlink(filePath);
  } catch (error) {
    if (!isMissingFile(error)) throw error;
  }
}

export interface StoredFileInfo {
  size: number;
  modifiedAt: Date;
}

/** Size and modification time of a stored file, or undefined if it is not in storage. */
export async function getFileInfo(
  storedPath: string,
): Promise<StoredFileInfo | undefined> {
  const filePath = resolveStoredPath(storedPath);
  if (!filePath) return undefined;
  try {
    const info = await stat(filePath);
    return info.isFile()
      ? { size: info.size, modifiedAt: info.mtime }
      : undefined;
  } catch (error) {
    if (isMissingFile(error)) return undefined;
    throw error;
  }
}

/** Streams a stored file, optionally only the bytes start..end (both inclusive). */
export function createFileStream(
  storedPath: string,
  range?: { start: number; end: number },
): ReadStream {
  const filePath = resolveStoredPath(storedPath);
  if (!filePath) throw new Error("Not a stored file path.");
  return createReadStream(filePath, range);
}
