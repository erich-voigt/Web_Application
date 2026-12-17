import { ApiError, getToken } from "./api";
import type { Resource } from "./api";

/**
 * Downloads a resource through GET /api/resources/:id/download and saves it
 * with the browser. The request needs the Authorization header, so a plain
 * <a href> link can't be used: the file is fetched first, then saved.
 * (The whole file is held in memory while it downloads.)
 */
export async function downloadResource(resource: Resource): Promise<void> {
  const token = getToken();
  let response: Response;
  try {
    response = await fetch(
      `/api/resources/${encodeURIComponent(resource.id)}/download`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} },
    );
  } catch {
    throw new ApiError(
      "Could not reach the server. Is the backend running?",
      0,
    );
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(
      data.error ?? "The download failed.",
      response.status,
      data.code,
    );
  }

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = resource.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the save before freeing the memory.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
