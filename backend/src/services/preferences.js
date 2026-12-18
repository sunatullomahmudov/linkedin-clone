import { readData, updateData } from "../utils/db.js";

const file = "preferences.json";
const defaults = {
  feed: "all",
  jobNotifications: true,
  networkNotifications: true,
  postNotifications: true,
};

export async function getPreferences(userId) {
  const rows = await readData(file);
  return { ...defaults, ...rows.find((row) => row.userId === userId)?.values };
}

export function savePreferences(userId, values) {
  if (!values || typeof values !== "object" || Array.isArray(values)) {
    throw Object.assign(new Error("Provide account preferences."), { status: 400 });
  }
  const entries = Object.entries(values);
  for (const [key, value] of entries) {
    const valid = key === "feed" ? ["all", "network"].includes(value) :
      Object.hasOwn(defaults, key) && typeof value === "boolean";
    if (!valid) throw Object.assign(new Error("Choose a valid preference."), { status: 400 });
  }
  return updateData(file, (rows) => {
    let row = rows.find((item) => item.userId === userId);
    if (!row) {
      row = { userId, values: { ...defaults } };
      rows.push(row);
    }
    Object.assign(row.values, Object.fromEntries(entries));
    return { ...defaults, ...row.values };
  });
}

export async function allowsNotification(userId, type) {
  const preferences = await getPreferences(userId);
  if (["application", "application_status"].includes(type)) return preferences.jobNotifications;
  if (["reaction", "comment", "repost", "mention"].includes(type)) return preferences.postNotifications;
  return preferences.networkNotifications;
}
