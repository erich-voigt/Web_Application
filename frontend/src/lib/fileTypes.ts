import type { ResourceType } from "./api";

export const MAX_UPLOAD_MB = 100;

/** Which file extensions belong to which resource type. Keep in sync with backend/src/config/storage.ts. */
export const EXTENSIONS_BY_TYPE: Record<ResourceType, string[]> = {
  pdf: ["pdf"],
  slides: ["ppt", "pptx", "odp", "key"],
  text: ["txt", "md", "rtf", "csv", "log"],
  video: ["mp4", "mov", "webm", "mkv", "avi"],
  "3d-model": ["glb", "gltf", "obj", "stl", "fbx"],
};

const allExtensions = Object.values(EXTENSIONS_BY_TYPE).flat();

/** Value for the file input's `accept` attribute. */
export const UPLOAD_ACCEPT = allExtensions.map((e) => `.${e}`).join(",");

export const SUPPORTED_EXTENSIONS_LABEL = allExtensions
  .map((e) => `.${e}`)
  .join(", ");

export function detectResourceType(fileName: string): ResourceType | undefined {
  const dot = fileName.lastIndexOf(".");
  if (dot <= 0) return undefined;
  const extension = fileName.slice(dot + 1).toLowerCase();
  for (const [type, extensions] of Object.entries(EXTENSIONS_BY_TYPE)) {
    if (extensions.includes(extension)) return type as ResourceType;
  }
  return undefined;
}
