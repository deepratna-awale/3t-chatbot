/**
 * A knowledge source feeds documents into the RAG index.
 * Add a source by implementing this interface and listing it in ./index.ts.
 */
export interface KnowledgeDocument {
  /** Stable id, shown as the citation, e.g. "local:verafin" or "github:sd-parsers/README" */
  id: string;
  title: string;
  /** Markdown or plain text */
  text: string;
  /** Where a visitor can read the original, if public */
  url?: string;
  /** Ids from content/portfolio.ts this document is about */
  related: string[];
}

export interface KnowledgeSource {
  id: string;
  name: string;
  /** Return every document. Called when the index is (re)built, at most once an hour. */
  load(): Promise<KnowledgeDocument[]>;
}

/** Splits "---\nkey: value\n---\nbody" front matter. Supports strings and [a, b] lists. */
export function parseFrontMatter(raw: string) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match)
    return { data: {} as Record<string, string | string[]>, body: raw };
  const data: Record<string, string | string[]> = {};
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    const value = kv[2].trim();
    data[kv[1]] = value.startsWith('[')
      ? value
          .replace(/^\[|\]$/g, '')
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean)
      : value.replace(/^['"]|['"]$/g, '');
  }
  return { data, body: match[2] };
}
