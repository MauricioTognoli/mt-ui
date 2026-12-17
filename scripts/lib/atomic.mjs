import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

async function readOrNull(file) {
  try {
    return await readFile(file, "utf8");
  } catch {
    return null;
  }
}

export async function writeFilesAtomically(files) {
  const pending = [];
  for (const [file, content] of Object.entries(files)) {
    const previous = await readOrNull(file);
    if (previous === content) continue;
    pending.push({ file, previous, temp: `${file}.${process.pid}.tmp`, content });
  }
  const renamed = [];
  try {
    for (const entry of pending) {
      await mkdir(path.dirname(entry.file), { recursive: true });
      await writeFile(entry.temp, entry.content, "utf8");
    }
    for (const entry of pending) {
      await rename(entry.temp, entry.file);
      renamed.push(entry);
    }
  } catch (error) {
    for (const entry of pending) await rm(entry.temp, { force: true });
    for (const entry of renamed) {
      if (entry.previous === null) await rm(entry.file, { force: true });
      else await writeFile(entry.file, entry.previous, "utf8");
    }
    throw error;
  }
  return pending.map((entry) => entry.file);
}
