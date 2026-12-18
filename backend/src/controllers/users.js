import { getProfile, updateProfile } from "../services/users.js";

export async function getUser(request, response) {
  const profile = await getProfile(request.params.id);
  response.json(profile);
}

export async function updateMe(request, response) {
  const profile = await updateProfile(request.user.id, request.body ?? {});
  response.json(profile);
}
