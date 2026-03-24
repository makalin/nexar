import { extname } from "node:path";

export function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function escapeAttribute(value: unknown): string {
  return escapeHtml(value);
}

export function createHtmlDocument(options: {
  title: string;
  body: string;
  lang?: string;
  head?: string;
}): string {
  const lang = options.lang ?? "en";
  const head = options.head ?? "";

  return [
    "<!doctype html>",
    `<html lang="${escapeAttribute(lang)}">`,
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapeHtml(options.title)}</title>`,
    head,
    "</head>",
    `<body>${options.body}</body>`,
    "</html>",
  ].join("\n");
}

export function injectBeforeBodyEnd(html: string, snippet: string): string {
  const closingBodyIndex = html.lastIndexOf("</body>");
  if (closingBodyIndex === -1) {
    return `${html}\n${snippet}`;
  }

  return `${html.slice(0, closingBodyIndex)}${snippet}\n${html.slice(closingBodyIndex)}`;
}

export function inferLoaderFromPath(filePath: string): "ts" | "tsx" | "js" | "jsx" {
  switch (extname(filePath)) {
    case ".tsx":
      return "tsx";
    case ".jsx":
      return "jsx";
    case ".js":
    case ".mjs":
      return "js";
    default:
      return "ts";
  }
}
