import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { createNexarApp } from "../src/app";

const rootDir = join(process.cwd(), "example");
const app = createNexarApp({ rootDir });

describe("createNexarApp", () => {
  test("renders the homepage", async () => {
    const response = await app.fetch(new Request("http://localhost:3000/"));
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("Next.js called. It wants its excuses back.");
    expect(html).toContain('data-nexar-island="live-counter"');
    expect(html).toContain("/__nexar/runtime.js");
  });

  test("matches dynamic routes", async () => {
    const response = await app.fetch(new Request("http://localhost:3000/docs/routing"));
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("<h1>routing</h1>");
  });

  test("serves static assets", async () => {
    const response = await app.fetch(new Request("http://localhost:3000/main.css"));
    const css = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/css");
    expect(css).toContain("--accent");
  });

  test("serves transpiled island modules", async () => {
    const response = await app.fetch(new Request("http://localhost:3000/__nexar/islands/live-counter.js"));
    const source = await response.text();

    expect(response.status).toBe(200);
    expect(source).toContain("mountCounter");
  });
});
