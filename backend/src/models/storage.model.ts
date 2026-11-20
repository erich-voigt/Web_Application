import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { STORED_PATH_PREFIX, uploadsDirectory } from "../config/storage.js";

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
  if (!storedPath.startsWith(STORED_PATH_PREFIX)) return;
  // basename() prevents a crafted path from reaching outside the uploads folder.
  const storedName = path.basename(storedPath);
  try {
    await unlink(path.join(uploadsDirectory, storedName));
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT"))
      throw error;
  }
}
