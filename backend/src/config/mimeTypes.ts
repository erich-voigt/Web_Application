import path from "node:path";

/** Content-Type sent with each downloadable file extension. Keep in step with EXTENSIONS_BY_TYPE in storage.ts. */
const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odp: "application/vnd.oasis.opendocument.presentation",
  key: "application/vnd.apple.keynote",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  rtf: "application/rtf",
  csv: "text/csv; charset=utf-8",
  log: "text/plain; charset=utf-8",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  glb: "model/gltf-binary",
  gltf: "model/gltf+json",
  obj: "model/obj",
  stl: "model/stl",
  fbx: "application/octet-stream",
};

export function contentTypeFor(fileName: string): string {
  const extension = path.extname(fileName).slice(1).toLowerCase();
  return MIME_BY_EXTENSION[extension] ?? "application/octet-stream";
}
