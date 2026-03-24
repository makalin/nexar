import { createHtmlDocument, escapeHtml } from "../../src/index";

export default function indexPage(ctx: { island: (name: string, props?: Record<string, unknown>, directive?: "load" | "idle" | "visible" | `media:${string}`) => string }) {
  const heroTitle = "Next.js called. It wants its excuses back.";

  return createHtmlDocument({
    title: "Nexar",
    head: '  <link rel="stylesheet" href="/main.css">',
    body: `
      <main class="shell">
        <section class="hero">
          <p class="eyebrow">Bun-native. Zero dependencies. Islands by default.</p>
          <h1>${escapeHtml(heroTitle)}</h1>
          <p class="lede">HTML first on the server, only the JavaScript you ask for on the client.</p>
        </section>

        <section class="panel">
          <div>
            <h2>Live counter island</h2>
            <p>Hydrated only when the panel enters the viewport.</p>
          </div>
          ${ctx.island("live-counter", { initial: 3, step: 1 }, "visible")}
        </section>

        <section class="panel">
          <h2>File-based routes</h2>
          <p>Dynamic pages work too. Try <a href="/docs/routing">/docs/routing</a>.</p>
        </section>
      </main>
    `,
  });
}
