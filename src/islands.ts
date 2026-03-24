import { readFileSync } from "node:fs";
import { join } from "node:path";
import { relativePosix, walkFiles } from "./fs";
import { escapeAttribute } from "./utils";
import type { IslandDirective } from "./types";

const MODULE_EXTENSIONS = /\.(ts|tsx|js|jsx)$/;

export function buildIslandManifest(islandsDir: string): Map<string, string> {
  const manifest = new Map<string, string>();

  for (const filePath of walkFiles(islandsDir)) {
    if (!MODULE_EXTENSIONS.test(filePath)) {
      continue;
    }

    const relativePath = relativePosix(islandsDir, filePath).replace(MODULE_EXTENSIONS, "");
    manifest.set(relativePath, filePath);
    manifest.set(relativePath.split("/").at(-1) ?? relativePath, filePath);
  }

  return manifest;
}

export function createIslandRenderer(islandNamesUsed: Set<string>) {
  return (name: string, props: Record<string, unknown> = {}, directive: IslandDirective = "load") => {
    islandNamesUsed.add(name);
    const encodedProps = escapeAttribute(JSON.stringify(props));

    return [
      `<div data-nexar-island="${escapeAttribute(name)}"`,
      ` data-nexar-props="${encodedProps}"`,
      ` data-nexar-directive="${escapeAttribute(directive)}"></div>`,
    ].join("");
  };
}

export function createRuntimeSnippet(): string {
  return '\n<script type="module" src="/__nexar/runtime.js"></script>';
}

export function getClientRuntimeSource(): string {
  return `
const started = new WeakSet();

function parseProps(value) {
  if (!value) return {};
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

async function mountIsland(element) {
  if (started.has(element)) return;
  started.add(element);

  const name = element.dataset.nexarIsland;
  if (!name) return;

  const module = await import("/__nexar/islands/" + encodeURIComponent(name) + ".js");
  const props = parseProps(element.dataset.nexarProps);
  if (typeof module.default === "function") {
    await module.default(element, props);
  }
}

function whenVisible(element) {
  if (!("IntersectionObserver" in window)) {
    return mountIsland(element);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.disconnect();
      mountIsland(element);
      break;
    }
  });

  observer.observe(element);
}

function whenIdle(element) {
  const idle = window.requestIdleCallback ?? ((callback) => window.setTimeout(callback, 1));
  idle(() => mountIsland(element));
}

function whenMedia(element, query) {
  const media = window.matchMedia(query);
  if (media.matches) {
    mountIsland(element);
    return;
  }

  const listener = (event) => {
    if (!event.matches) return;
    media.removeEventListener("change", listener);
    mountIsland(element);
  };

  media.addEventListener("change", listener);
}

for (const element of document.querySelectorAll("[data-nexar-island]")) {
  const directive = element.dataset.nexarDirective ?? "load";
  if (directive === "load") {
    mountIsland(element);
    continue;
  }

  if (directive === "idle") {
    whenIdle(element);
    continue;
  }

  if (directive === "visible") {
    whenVisible(element);
    continue;
  }

  if (directive.startsWith("media:")) {
    whenMedia(element, directive.slice("media:".length));
    continue;
  }

  mountIsland(element);
}
`.trim();
}

export function transpileIslandModule(filePath: string): string {
  const source = readFileSync(filePath, "utf8");
  const loader = filePath.endsWith(".tsx")
    ? "tsx"
    : filePath.endsWith(".jsx")
      ? "jsx"
      : filePath.endsWith(".js") || filePath.endsWith(".mjs")
        ? "js"
        : "ts";

  return new Bun.Transpiler({ loader }).transformSync(source);
}
