import { constants } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

export async function installDemoPhoto(name, number) {
  const directory = join(process.cwd(), "uploads", "images");
  const filename = `d2e698a9-ab61-43fe-a7b9-${String(number).padStart(12, "0")}.jpg`;
  await mkdir(directory, { recursive: true });
  try {
    await copyFile(new URL(`./demo-media/${name}.jpg`, import.meta.url), join(directory, filename), constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  return `/uploads/images/${filename}`;
}
