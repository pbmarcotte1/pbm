import type { MarkdownInstance } from 'astro';

export interface WritingMetadata {
  title: string;
  description: string;
  published: string;
  updated?: string;
}

// Only finished Markdown pages belong here; keep drafts outside src/pages/.
const pages = import.meta.glob<MarkdownInstance<WritingMetadata>>('../pages/writing/*.md', { eager: true });

export const writing = Object.entries(pages).map(([path, page]) => {
  const { title, description, published, updated } = page.frontmatter;
  const validDate = (date: string) => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
  if (!title?.trim() || !description?.trim() || !validDate(published) || (updated !== undefined && (!validDate(updated) || updated < published)) || !page.url) {
    throw new Error(`Invalid writing metadata in ${path}: title, description, and quoted ISO publication date are required; updated cannot precede publication.`);
  }
  return { title, description, published, updated, url: page.url };
}).sort((a, b) => b.published.localeCompare(a.published) || a.url.localeCompare(b.url));
