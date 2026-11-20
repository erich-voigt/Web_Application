export type ResourceType = "pdf" | "slides" | "text" | "video" | "3d-model";
export type ResourceVisibility = "private" | "public";
export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  ownerId: string;
  visibility: ResourceVisibility;
  path: string;
  createdAt: string;
  updatedAt: string;
}

/** A resource as shown to a specific user. Omits the storage path and adds display/access info. */
export interface ResourceView extends Omit<Resource, "path"> {
  ownerName: string;
  /** The viewing user owns this resource. */
  isOwn: boolean;
  /** Someone else shared this resource directly with the viewing user. */
  isSharedWithMe: boolean;
  /** The viewing user may rename, share and delete it (owner, or any admin). */
  canManage: boolean;
}
