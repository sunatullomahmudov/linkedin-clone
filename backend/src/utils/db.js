import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const directory = join(process.cwd(), "data");
const pendingWrites = new Map();

export async function readData(fileName) {
  try {
    return JSON.parse(await readFile(join(directory, fileName), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

export function updateData(fileName, update) {
  const previous = pendingWrites.get(fileName) ?? Promise.resolve();
  const operation = previous.then(async () => {
    const records = await readData(fileName);
    const result = update(records);

    await mkdir(directory, { recursive: true });
    const temporaryFile = join(directory, `${fileName}.${randomUUID()}.tmp`);

    try {
      await writeFile(temporaryFile, JSON.stringify(records, null, 2));
      await rename(temporaryFile, join(directory, fileName));
    } finally {
      await rm(temporaryFile, { force: true });
    }

    return result;
  });

  // A failed update must leave the queue usable for the next request.
  const next = operation.catch(() => {});
  pendingWrites.set(fileName, next);
  return operation;
}

