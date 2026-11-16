import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);

// Works in development (src/config) and after compilation (dist/config).
const sourceRoot = path.resolve(currentDirectory, "../../");
export const dataDirectory = path.join(sourceRoot, "data");

export const collectionFiles = {
  users: path.join(dataDirectory, "users.json"),
  resources: path.join(dataDirectory, "resources.json"),
  shares: path.join(dataDirectory, "shares.json"),
} as const;
