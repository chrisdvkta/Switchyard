import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { FileStorage } from "./types";

export function createLocalStorage(directory: string): FileStorage {
  return {
    async save(path, content) {
      const target = join(directory, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, content);
    },
    read(path) {
      return readFile(join(directory, path));
    },
    async remove(paths) {
      await Promise.all(
        paths.map((path) => rm(join(directory, path), { force: true })),
      );
    },
  };
}
