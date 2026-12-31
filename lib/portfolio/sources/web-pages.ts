import 'server-only';
import type { KnowledgeDocument, KnowledgeSource } from './types';

/**
 * Public web pages, such as a blog post or a talk page, read as plain text.
 * Set KNOWLEDGE_URLS to a comma-separated list to turn it on.
 */
export function webPageSource(
  urls = (process.env.KNOWLEDGE_URLS ?? '')
    .split(',')
    .map((u) => u.trim())
    .filter((u) => u.startsWith('https://')),
): KnowledgeSource {
  return {
    id: 'web',
    name: 'Web pages',
    async load() {
      const docs = await Promise.all(
        urls.map(async (url): Promise<KnowledgeDocument | null> => {
          try {
            const response = await fetch(url, {
              signal: AbortSignal.timeout(6000),
              next: { revalidate: 3600 },
            });
            if (!response.ok) return null;
            const html = await response.text();
            const title = html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? url;
            const text = html
              .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .slice(0, 20000);
            return { id: `web:${url}`, title, text, url, related: [] };
          } catch {
            return null;
          }
        }),
      );
      return docs.filter((d): d is KnowledgeDocument => d !== null);
    },
  };
}
