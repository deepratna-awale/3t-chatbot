import 'server-only';
import postgres from 'postgres';
import type { StoredHit, VectorStore } from './types';

export const EMBEDDING_DIMENSIONS = 1536;

/**
 * Knowledge chunks in Postgres (Neon) with pgvector for similarity search and
 * a generated tsvector column for full-text search.
 * The table is created by `pnpm knowledge:ingest`, never by a deploy.
 */
export function postgresStore(
  url = process.env.POSTGRES_URL,
): VectorStore | null {
  if (!url) return null;
  const sql = postgres(url, { max: 2, idle_timeout: 20 });

  const rowToHit = (row: Record<string, unknown>): StoredHit => ({
    id: row.id as string,
    docId: row.doc_id as string,
    title: row.title as string,
    heading: row.heading as string,
    text: row.text as string,
    url: (row.url as string | null) ?? undefined,
    related: (row.related as string[]) ?? [],
    source: row.source as string,
    score: Number(row.score),
  });

  return {
    name: 'Postgres + pgvector',

    async isReady() {
      try {
        const [row] =
          await sql`select to_regclass('public."KnowledgeChunk"') as t`;
        return Boolean(row?.t);
      } catch {
        return false;
      }
    },

    async replaceSource(source, chunks, embeddings) {
      await sql`create extension if not exists vector`;
      await sql`
        create table if not exists "KnowledgeChunk" (
          id text primary key,
          source text not null,
          doc_id text not null,
          title text not null,
          heading text not null,
          text text not null,
          url text,
          related text[] not null default '{}',
          embedding vector(${sql.unsafe(String(EMBEDDING_DIMENSIONS))}),
          search tsvector generated always as (
            to_tsvector('english', title || ' ' || heading || ' ' || text)
          ) stored,
          updated_at timestamptz not null default now()
        )`;
      await sql`create index if not exists "KnowledgeChunk_search_idx" on "KnowledgeChunk" using gin (search)`;
      await sql.begin(async (tx) => {
        await tx`delete from "KnowledgeChunk" where source = ${source}`;
        for (const [i, c] of chunks.entries()) {
          const vector = embeddings?.[i]
            ? `[${embeddings[i].join(',')}]`
            : null;
          await tx`
            insert into "KnowledgeChunk" (id, source, doc_id, title, heading, text, url, related, embedding)
            values (${c.id}, ${source}, ${c.docId}, ${c.title}, ${c.heading}, ${c.text}, ${c.url ?? null}, ${c.related}, ${vector}::vector)`;
        }
      });
    },

    async searchByVector(embedding, limit) {
      const vector = `[${embedding.join(',')}]`;
      const rows = await sql`
        select *, 1 - (embedding <=> ${vector}::vector) as score
        from "KnowledgeChunk"
        where embedding is not null
        order by embedding <=> ${vector}::vector
        limit ${limit}`;
      return rows.map(rowToHit);
    },

    async searchByText(query, limit) {
      const rows = await sql`
        select *, ts_rank(search, websearch_to_tsquery('english', ${query})) as score
        from "KnowledgeChunk"
        where search @@ websearch_to_tsquery('english', ${query})
           or search @@ to_tsquery('english', ${
             query
               .split(/\W+/)
               .filter((w) => w.length > 2)
               .join(' | ') || 'x'
           })
        order by score desc
        limit ${limit}`;
      return rows.map(rowToHit);
    },

    async stats() {
      const [row] = await sql`
        select count(*)::int as chunks, count(embedding)::int as embedded, max(updated_at) as updated
        from "KnowledgeChunk"`;
      return {
        chunks: row?.chunks ?? 0,
        embedded: row?.embedded ?? 0,
        updatedAt: row?.updated ? new Date(row.updated).toISOString() : null,
      };
    },
  };
}
