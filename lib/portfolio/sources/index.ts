import { githubReadmeSource } from './github-readmes';
import { localMarkdownSource } from './local-markdown';
import type { KnowledgeSource } from './types';
import { webPageSource } from './web-pages';
import { s3Source } from './s3';

/**
 * Every source the RAG index reads from. To connect another one (Notion, Google Drive,
 * a CMS, an RSS feed...), write a function that returns a KnowledgeSource and add it here.
 * Keep any credentials it needs in environment variables, never in the repo.
 */
export function knowledgeSources(): KnowledgeSource[] {
  return [
    localMarkdownSource(),
    githubReadmeSource(),
    webPageSource(),
    s3Source(),
  ];
}

export type { KnowledgeDocument, KnowledgeSource } from './types';
