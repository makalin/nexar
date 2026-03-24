import { join } from "node:path";
import { createNexarApp } from "./app";

const rootDir = process.env.APP_ROOT
  ? join(process.cwd(), process.env.APP_ROOT)
  : join(process.cwd(), "example");
const app = createNexarApp({ rootDir });
const port = Number(process.env.PORT ?? 3000);

console.log(`Nexar dev server running on http://localhost:${port}`);
console.log(`App root: ${rootDir}`);

Bun.serve({
  port,
  fetch: app.fetch,
});
