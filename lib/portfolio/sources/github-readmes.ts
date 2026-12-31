import 'server-only';
import { projects } from '@/content/portfolio';
import type { KnowledgeDocument, KnowledgeSource } from './types';

/** The live README of every project that has a public GitHub repo */
export function githubReadmeSource(): KnowledgeSource {
  return {
    id: 'github',
    name: 'GitHub READMEs',
    async load() {
      const docs = await Promise.all(
        projects
          .filter((p) => p.metrics.githubRepo)
          .map(async (p): Promise<KnowledgeDocument | null> => {
            const repo = p.metrics.githubRepo as string;
            try {
              const response = await fetch(
                `https://api.github.com/repos/${repo}/readme`,
                {
                  headers: {
                    Accept: 'application/vnd.github.raw+json',
                    ...(process.env.GITHUB_TOKEN && {
                      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
                    }),
                  },
                  signal: AbortSignal.timeout(6000),
                  next: { revalidate: 3600 },
                },
              );
              if (!response.ok) return null;
              const text = (await response.text()).slice(0, 20000);
              return {
                id: `github:${repo}`,
                title: `${p.title} README`,
                text,
                url: `https://github.com/${repo}`,
                related: [p.id],
              };
            } catch {
              return null;
            }
          }),
      );
      return docs.filter((d): d is KnowledgeDocument => d !== null);
    },
  };
}
