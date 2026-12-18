import { createNotification } from "../utils/createNotification.js";
import { readData } from "../utils/db.js";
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
  const type = targetType(request);
  const id = request.params.id;
  const follow = await toggleFollow(request.user.id, type, id);
  if (follow.following) {
    const company = type === "company" ? (await readData("companies.json")).find((item) => item.id === id) : null;
    const recipient = type === "user" ? id : company?.ownerId;
    if (recipient) await createNotification(recipient, type === "user" ? "follow" : "company_follow", request.user.id, type === "user" ? request.user.id : id);
  }
  response.json(follow);
}
