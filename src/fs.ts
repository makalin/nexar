import { readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

export function walkFiles(rootDir: string): string[] {
  if (!existsSync(rootDir)) {
    return [];
  }

  const results: string[] = [];
  for (const entry of readdirSync(rootDir)) {
    const absolutePath = join(rootDir, entry);
    const stats = statSync(absolutePath);

    if (stats.isDirectory()) {
      results.push(...walkFiles(absolutePath));
      continue;
    }

    results.push(absolutePath);
  }

  return results;
}

export function toPosixPath(pathname: string): string {
  return pathname.split(sep).join("/");
}

export function relativePosix(rootDir: string, absolutePath: string): string {
  return toPosixPath(relative(rootDir, absolutePath));
}
