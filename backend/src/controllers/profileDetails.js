import { createNotification } from "../utils/createNotification.js";
import { getProfile } from "../services/users.js";
import { changeSkill, endorseSkill, getProfilePosts, getProfileViews, removeHistory, saveHistory } from "../services/profileDetails.js";

export function createHistory(section) {
  return async (request, response) => {
    response.status(201).json(await saveHistory(request.user.id, section, null, request.body ?? {}));
  };
}

export function updateHistory(section) {
  return async (request, response) => {
    response.json(await saveHistory(request.user.id, section, request.params.entryId, request.body ?? {}));
  };
}

export function deleteHistory(section) {
  return async (request, response) => {
    response.json(await removeHistory(request.user.id, section, request.params.entryId));
  };
}

export async function addSkill(request, response) {
  await changeSkill(request.user.id, request.body?.name, false);
  response.status(201).json((await getProfile(request.user.id)).skills);
}

export async function deleteSkill(request, response) {
  await changeSkill(request.user.id, request.params.name, true);
  response.json((await getProfile(request.user.id)).skills);
}

export async function endorse(request, response) {
  const skills = await endorseSkill(request.user.id, request.params.id, request.params.name);
  const skill = skills.find((item) => item.name === request.params.name);
  if (skill?.endorsedBy.includes(request.user.id)) {
    await createNotification(request.params.id, "endorsement", request.user.id, request.params.id);
  }
  response.json((await getProfile(request.params.id)).skills);
}

export async function getViews(request, response) {
  response.json(await getProfileViews(request.user.id));
}

export async function getPosts(request, response) {
  response.json(await getProfilePosts(request.params.id));
}
