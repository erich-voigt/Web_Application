import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { dataDirectory, collectionFiles } from "../config/database.js";
export type CollectionName = keyof typeof collectionFiles;
const writeQueues = new Map<CollectionName, Promise<void>>();
export async function readCollection<T>(
  collection: CollectionName,
): Promise<T[]> {
  await mkdir(dataDirectory, { recursive: true });
  const filePath = collectionFiles[collection];
  try {
    const parsed: unknown = JSON.parse(await readFile(filePath, "utf-8"));
    if (!Array.isArray(parsed))
      throw new Error(`The ${collection} collection must be a JSON array.`);
    return parsed as T[];
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      await writeFile(filePath, "[]\n", "utf-8");
      return [];
    }
    throw error;
  }
}
export async function writeCollection<T>(
  collection: CollectionName,
  records: T[],
): Promise<void> {
  const previous = writeQueues.get(collection) ?? Promise.resolve();
  const current = previous
    .catch(() => undefined)
    .then(async () => {
      await mkdir(dataDirectory, { recursive: true });
      const filePath = collectionFiles[collection];
      const temp = `${filePath}.tmp`;
      await writeFile(temp, `${JSON.stringify(records, null, 2)}\n`, "utf-8");
      await rename(temp, filePath);
    });
  writeQueues.set(collection, current);
  try {
    await current;
  } finally {
    if (writeQueues.get(collection) === current) writeQueues.delete(collection);
  }
}
