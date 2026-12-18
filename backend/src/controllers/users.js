import { getProfile, updateProfile } from "../services/users.js";
import { recordProfileView } from "../services/profileDetails.js";
import { getRelationship, getSuggestions } from "../services/social.js";

export async function getUser(request, response) {
  const id = request.params.id;
  const viewerId = request.user.id;
  const profile = await getProfile(id);
  const relationship = await getRelationship(viewerId, id);
  await recordProfileView(id, viewerId);
  response.json({ ...profile, ...relationship });
}

export async function updateMe(request, response) {
  const profile = await updateProfile(request.user.id, request.body ?? {});
  response.json(profile);
}

export async function getUserSuggestions(request, response) {
  response.json(await getSuggestions(request.user.id));
}
