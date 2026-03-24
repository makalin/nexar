import { extname } from "node:path";
import type { CompiledRoute } from "./types";
import { relativePosix, walkFiles } from "./fs";

const PAGE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);

function normalizeRoutePath(pageRelativePath: string): string {
  const withoutExtension = pageRelativePath.replace(/\.[^.]+$/, "");
  const segments = withoutExtension.split("/");
  const normalizedSegments = segments.map((segment) => {
    if (segment === "index") {
      return "";
    }

    if (segment.startsWith("[") && segment.endsWith("]")) {
      return `:${segment.slice(1, -1)}`;
    }

    return segment;
  });

  const pathname = `/${normalizedSegments.filter(Boolean).join("/")}`;
  return pathname === "" ? "/" : pathname;
}

function compilePattern(pathname: string): { pattern: RegExp; paramNames: string[] } {
  const paramNames: string[] = [];
  const expression = pathname
    .split("/")
    .map((segment) => {
      if (segment.startsWith(":")) {
        paramNames.push(segment.slice(1));
        return "([^/]+)";
      }

      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");

  return {
    pattern: new RegExp(`^${expression}$`),
    paramNames,
  };
}

export function buildRoutes(pagesDir: string): CompiledRoute[] {
  return walkFiles(pagesDir)
    .filter((filePath) => PAGE_EXTENSIONS.has(extname(filePath)))
    .map((filePath) => {
      const pageRelativePath = relativePosix(pagesDir, filePath);
      const pathname = normalizeRoutePath(pageRelativePath);
      const { pattern, paramNames } = compilePattern(pathname);

      return {
        filePath,
        pathname,
        pattern,
        paramNames,
      };
    })
    .sort((left, right) => left.pathname.localeCompare(right.pathname));
}

export function matchRoute(routes: CompiledRoute[], pathname: string) {
  for (const route of routes) {
    const match = route.pattern.exec(pathname);
    if (!match) {
      continue;
    }

    const params = Object.fromEntries(
      route.paramNames.map((name, index) => [name, decodeURIComponent(match[index + 1] ?? "")]),
    );

    return { route, params };
  }

  return null;
}
