import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { buildRoutes, matchRoute } from "./router";
import { createIslandRenderer, createRuntimeSnippet, buildIslandManifest, getClientRuntimeSource, transpileIslandModule } from "./islands";
import { injectBeforeBodyEnd } from "./utils";
import type { NexarAppOptions, PageModule } from "./types";

function contentTypeForPath(pathname: string): string {
  if (pathname.endsWith(".css")) return "text/css; charset=utf-8";
  if (pathname.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (pathname.endsWith(".json")) return "application/json; charset=utf-8";
  if (pathname.endsWith(".svg")) return "image/svg+xml";
  if (pathname.endsWith(".png")) return "image/png";
  if (pathname.endsWith(".jpg") || pathname.endsWith(".jpeg")) return "image/jpeg";
  return "text/plain; charset=utf-8";
}

export function createNexarApp(options: NexarAppOptions) {
  const pagesDir = options.pagesDir ?? join(options.rootDir, "pages");
  const islandsDir = options.islandsDir ?? join(options.rootDir, "islands");
  const staticDir = options.staticDir ?? join(options.rootDir, "static");

  const routes = buildRoutes(pagesDir);
  const islands = buildIslandManifest(islandsDir);

  async function renderRoute(request: Request, pathname: string): Promise<Response | null> {
    const matched = matchRoute(routes, pathname);
    if (!matched) {
      return null;
    }

    const moduleUrl = pathToFileURL(matched.route.filePath).href;
    const page = (await import(moduleUrl)) as PageModule;
    const islandNamesUsed = new Set<string>();
    const html = await page.default({
      params: matched.params,
      pathname,
      request,
      island: createIslandRenderer(islandNamesUsed),
    });
    const finalHtml = islandNamesUsed.size > 0 ? injectBeforeBodyEnd(html, createRuntimeSnippet()) : html;

    return new Response(finalHtml, {
      headers: {
        "content-type": "text/html; charset=utf-8",
      },
    });
  }

  async function serveStatic(pathname: string): Promise<Response | null> {
    const filePath = join(staticDir, pathname.replace(/^\/+/, ""));
    if (!existsSync(filePath)) {
      return null;
    }

    if (!statSync(filePath).isFile()) {
      return null;
    }

    return new Response(Bun.file(filePath), {
      headers: {
        "content-type": contentTypeForPath(filePath),
      },
    });
  }

  async function serveInternal(pathname: string): Promise<Response | null> {
    if (pathname === "/__nexar/runtime.js") {
      return new Response(getClientRuntimeSource(), {
        headers: {
          "content-type": "text/javascript; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    }

    if (!pathname.startsWith("/__nexar/islands/")) {
      return null;
    }

    const encodedName = pathname.slice("/__nexar/islands/".length).replace(/\.js$/, "");
    const name = decodeURIComponent(encodedName);
    const filePath = islands.get(name);

    if (!filePath) {
      return new Response("Island not found", { status: 404 });
    }

    return new Response(transpileIslandModule(filePath), {
      headers: {
        "content-type": "text/javascript; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  return {
    routes,
    islands,
    async fetch(request: Request): Promise<Response> {
      const url = new URL(request.url);

      const internal = await serveInternal(url.pathname);
      if (internal) {
        return internal;
      }

      const staticResponse = await serveStatic(url.pathname);
      if (staticResponse) {
        return staticResponse;
      }

      const pageResponse = await renderRoute(request, url.pathname);
      if (pageResponse) {
        return pageResponse;
      }

      return new Response("Not Found", { status: 404 });
    },
  };
}
