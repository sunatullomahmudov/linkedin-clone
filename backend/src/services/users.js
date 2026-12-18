import { readData, updateData } from "../utils/db.js";
import { personSummary } from "./social.js";

const usersFile = "users.json";
const editableFields = ["firstName", "lastName", "headline", "location", "about"];

function profileError(status, message) {
  return Object.assign(new Error(message), { status });
}

function profileOf(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    headline: user.headline ?? "",
    location: user.location ?? "",
    about: user.about ?? "",
    avatarUrl: user.avatarUrl ?? "",
    coverUrl: user.coverUrl ?? "",
    experience: user.experience ?? [],
    education: user.education ?? [],
    skills: user.skills ?? [],
  };
}

export async function getProfile(id) {
  const users = await readData(usersFile);
  const user = users.find((item) => item.id === id);
  if (!user) throw profileError(404, "Profile not found.");

  const profile = profileOf(user);
  const byId = new Map(users.map((item) => [item.id, item]));
  profile.skills = profile.skills.map((skill) => ({
    ...skill,
    endorsedBy: skill.endorsedBy ?? [],
    endorsers: (skill.endorsedBy ?? []).flatMap((endorserId) => {
      const endorser = byId.get(endorserId);
      return endorser ? [personSummary(endorser)] : [];
    }),
  }));
  return profile;
}

export async function updateProfile(id, body, image = {}) {
  const changes = {};

  for (const field of editableFields) {
    if (!Object.hasOwn(body, field)) continue;
    const value = body[field];

    if (typeof value !== "string") throw profileError(400, `${field} must be text.`);
    changes[field] = value.trim();
  }

  if (changes.firstName === "" || changes.lastName === "") {
    throw profileError(400, "Enter your first and last name.");
  }

  return updateData(usersFile, (users) => {
    const user = users.find((item) => item.id === id);
    if (!user) throw profileError(404, "Profile not found.");

    Object.assign(user, changes, image);
    return profileOf(user);
  });
}
