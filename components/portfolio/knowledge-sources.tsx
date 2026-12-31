'use client';

import { type KnowledgeOutput, safeHref } from './types';

/** The passages retrieval returned, shown as citations under an answer */
export function KnowledgeSources({ result }: { result: KnowledgeOutput }) {
  if (!result.hits.length) return null;
  return (
    <details className="group rounded-2xl border border-border/60 bg-card/40 p-4">
      <summary className="cursor-pointer text-sm text-muted-foreground">
        {result.hits.length} sources retrieved for “{result.query}” (
        {result.method === 'embeddings' ? 'vector search' : 'keyword search'})
      </summary>
      <ol className="mt-3 flex flex-col gap-3">
        {result.hits.map((hit) => (
          <li key={hit.id} className="text-sm">
            <div className="font-medium">
              {safeHref(hit.url) ? (
                <a
                  href={safeHref(hit.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  {hit.title}
                </a>
              ) : (
                hit.title
              )}
              <span className="text-muted-foreground"> · {hit.heading}</span>
            </div>
            <p className="line-clamp-3 text-muted-foreground">{hit.text}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}
