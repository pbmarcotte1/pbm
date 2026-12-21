# Publishing original writing

Use the existing Astro site. No separate publication, CMS, newsletter, or schedule is needed.

## Publish a finished piece

1. Create a Markdown file under `src/pages/writing/` with a stable, lowercase, hyphenated filename. Its URL is `/writing/<filename-without-extension>`; do not rename it after publication without a redirect.
2. Add YAML frontmatter:
   - `layout: ../../layouts/Writing.astro`
   - `title`: the actual title, quoted.
   - `description`: a short, factual description, quoted.
   - `published`: the actual publication date, quoted as `YYYY-MM-DD`.
   - `updated`: optional; use only the date of a substantive published revision, also quoted. Never set it automatically on deployment.
3. Write the finished article below the frontmatter. The layout supplies the H1, author, and date; begin internal headings at H2. Cite sources beside the claims they support. Label observations, interpretations, and unanswered questions clearly. Describe only work and client details cleared for publication.
4. Run `npm run build && npm run test:seo`. Preview the article on mobile and desktop, including with JavaScript disabled. Check image alt text and dimensions if the piece contains images.
5. Review and deploy through the existing process. Then run `SITE_URL=https://patrickmarcotte.com npm run test:seo`.

`src/lib/writing.ts` validates metadata and lists finished Markdown pages. Real articles automatically appear in a **Writing** section on the homepage and in the sitemap. The section is absent until there is an article. There is deliberately no empty writing index, teaser, placeholder essay, RSS obligation, or new brand.

The layout uses the existing fonts, colors, reading column, and light/dark themes. Each article is static HTML with a canonical URL, social metadata, Article JSON-LD, and Patrick’s existing author identity. Publication and optional revision dates are visible and match structured data.

**Do not put drafts in `src/pages/`.** Astro publishes files there as routes; a `draft: true` field is not an access control or an exclusion mechanism in this workflow. Keep working notes outside that directory until ready. The old generated work-example material in `src/content/` remains unpublished and is not automatically imported.

## Useful material, when there is something worth sharing

Original investigations, field notes, and essays can show how Patrick frames decisions, checks evidence, builds tools, and changes his mind. Organizational leadership, international commercialization, technology, behavioral science, and strategic decisions are all in scope. Publish because a piece has something useful to say, not to fill a calendar.
