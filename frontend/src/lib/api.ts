export type UserRole = "admin" | "user";

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  approved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DirectoryUser {
  id: string;
  username: string;
}

const TOKEN_KEY = "auth_token";

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable: session just won't persist across reloads */
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown; file?: File } = {},
): Promise<T> {
  const token = getToken();
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? "GET",
      headers: {
        ...(options.file
          ? { "Content-Type": "application/octet-stream" }
          : options.body !== undefined
            ? { "Content-Type": "application/json" }
            : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body:
        options.file ??
        (options.body !== undefined ? JSON.stringify(options.body) : undefined),
    });
  } catch {
    throw new ApiError(
      "Could not reach the server. Is the backend running?",
      0,
    );
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new ApiError(
      data.error ?? "Request failed.",
      response.status,
      data.code,
    );
  return data as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: { email, password },
    }),
  register: (username: string, email: string, password: string) =>
    api<{ user: User; message: string }>("/auth/register", {
      method: "POST",
      body: { username, email, password },
    }),
  logout: () => api<void>("/auth/logout", { method: "POST" }),
  me: () => api<{ user: User }>("/auth/me"),
};

export const usersApi = {
  list: () => api<{ users: User[] }>("/users"),
  listPending: () => api<{ users: User[] }>("/users/pending"),
  approve: (id: string) =>
    api<{ user: User }>(`/users/${id}/approve`, { method: "POST" }),
  /** Names of all approved users, for choosing who to share with. */
  directory: () => api<{ users: DirectoryUser[] }>("/users/directory"),
  reject: (id: string) => api<void>(`/users/${id}/reject`, { method: "POST" }),
};

export type ResourceType = "pdf" | "slides" | "text" | "video" | "3d-model";
export type ResourceVisibility = "private" | "public";

export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  ownerId: string;
  ownerName: string;
  visibility: ResourceVisibility;
  isOwn: boolean;
  isSharedWithMe: boolean;
  /** The current user may rename, share and delete it (owner, or admin). */
  canManage: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Sharing {
  visibility: ResourceVisibility;
  /** Ids of the users the resource is shared with. */
  sharedWith: string[];
}

export const resourcesApi = {
  list: () => api<{ resources: Resource[] }>("/resources"),
  /** Uploads a file; the new resource is private and unshared. */
  upload: (file: File) =>
    api<{ resource: Resource }>(
      `/resources?name=${encodeURIComponent(file.name)}`,
      { method: "POST", file },
    ),
  rename: (id: string, name: string) =>
    api<{ resource: Resource }>(`/resources/${id}`, {
      method: "PATCH",
      body: { name },
    }),
  remove: (id: string) => api<void>(`/resources/${id}`, { method: "DELETE" }),
  getSharing: (id: string) => api<Sharing>(`/resources/${id}/sharing`),
  setSharing: (
    id: string,
    visibility: ResourceVisibility,
    sharedWith: string[],
  ) =>
    api<{ resource: Resource; sharedWith: string[] }>(
      `/resources/${id}/sharing`,
      { method: "PUT", body: { visibility, sharedWith } },
    ),
};
