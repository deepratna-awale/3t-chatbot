import 'server-only';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseFrontMatter, type KnowledgeSource } from './types';

/** Markdown notes in content/knowledge, the knowledge base that ships with the repo */
export function localMarkdownSource(
  dir = path.join(process.cwd(), 'content', 'knowledge'),
): KnowledgeSource {
  return {
    id: 'local',
    name: 'Knowledge notes',
    async load() {
      const files = (await readdir(dir)).filter((f) => f.endsWith('.md'));
      return Promise.all(
        files.map(async (file) => {
          const { data, body } = parseFrontMatter(
            await readFile(path.join(dir, file), 'utf8'),
          );
          const slug = file.replace(/\.md$/, '');
          return {
            id: `local:${slug}`,
            title: typeof data.title === 'string' ? data.title : slug,
            text: body,
            related: Array.isArray(data.related) ? data.related : [],
          };
        }),
      );
    },
  };
}
