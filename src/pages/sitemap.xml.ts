import type { APIRoute } from 'astro';
import { writing } from '../lib/writing';

// Only real pages. No empty writing index, section anchors, or fabricated lastmod.
const xml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET: APIRoute = ({ site }) => new Response(
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...writing.map(post => post.url)].map(path => `  <url><loc>${xml(new URL(path, site).href)}</loc></url>`).join('\n')}
</urlset>
`,
  { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
);
