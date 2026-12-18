import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { updateProfile } from "../services/users.js";

const uploadDirectory = join(process.cwd(), "uploads", "images");

function imageExtension(buffer) {
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (buffer.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "jpg";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  return "";
}

export async function uploadImage(request, response) {
  const { kind } = request.body ?? {};
  if (kind && kind !== "avatar" && kind !== "cover") {
    return response.status(400).json({ message: "Choose avatar or cover." });
  }

  const buffer = request.file?.buffer;
  const extension = buffer && imageExtension(buffer);
  if (!extension) return response.status(400).json({ message: "Upload a JPG, PNG or WebP image." });

  const name = `${randomUUID()}.${extension}`;
  const url = `/uploads/images/${name}`;
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(join(uploadDirectory, name), buffer);

  if (kind) {
    const field = kind === "avatar" ? "avatarUrl" : "coverUrl";
    const profile = await updateProfile(request.user.id, {}, { [field]: url });
    return response.status(201).json({ url, profile });
  }

  response.status(201).json({ url });
}
