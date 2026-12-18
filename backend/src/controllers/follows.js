import { getFollowStatus, toggleFollow } from "../services/social.js";

function targetType(request) {
  const { type } = request.params;
  if (type !== "user" && type !== "company") {
    throw Object.assign(new Error("Choose a user or company."), { status: 400 });
  }
  return type;
}

export async function followStatus(request, response) {
  response.json(await getFollowStatus(request.user.id, targetType(request), request.params.id));
}

export async function changeFollow(request, response) {
  response.json(await toggleFollow(request.user.id, targetType(request), request.params.id));
}
