import { findResourcesVisibleTo } from "../models/resource.model.js";
/** Lists every resource the logged-in user may see. Filtering/tabs are done in the client. */
export async function listResources(request, response) {
    const resources = await findResourcesVisibleTo(request.user);
    response.json({ resources });
}
