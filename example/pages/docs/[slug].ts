import { createHtmlDocument, escapeHtml } from "../../../src/index";

export default function docsPage(ctx: { params: Record<string, string> }) {
  const slug = ctx.params.slug ?? "unknown";

  return createHtmlDocument({
    title: `Docs: ${slug}`,
    head: '  <link rel="stylesheet" href="/main.css">',
    body: `
      <main class="shell">
        <section class="hero compact">
          <p class="eyebrow">Dynamic route</p>
          <h1>${escapeHtml(slug)}</h1>
          <p class="lede">This page was matched from <code>pages/docs/[slug].ts</code>.</p>
          <p><a href="/">Back home</a></p>
        </section>
      </main>
    `,
  });
}
