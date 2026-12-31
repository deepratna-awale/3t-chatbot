import 'server-only';
import { cosineSimilarity, embed, embedMany, gateway } from 'ai';
import { knowledgeSources, type KnowledgeDocument } from './sources';
import type { KnowledgeChunk } from './rag-types';
import { vectorStore } from './stores';

export type { KnowledgeChunk } from './rag-types';

export interface SearchHit extends KnowledgeChunk {
  score: number;
}

interface KnowledgeIndex {
  chunks: KnowledgeChunk[];
  embeddings: number[][] | null;
  builtAt: number;
  sources: Array<{
    id: string;
    name: string;
    documents: number;
    error?: string;
  }>;
}

const INDEX_TTL = 60 * 60 * 1000;
const EMBEDDING_MODEL =
  process.env.EMBEDDING_MODEL ?? 'openai/text-embedding-3-small';
const embeddingModel = () => gateway.embeddingModel(EMBEDDING_MODEL);
const MAX_CHUNK = 1200;

let index: KnowledgeIndex | null = null;
let building: Promise<KnowledgeIndex> | null = null;

/** Splits a document by Markdown headings, then by paragraphs when a section is long */
export function chunkDocument(
  doc: KnowledgeDocument,
  source: string,
): KnowledgeChunk[] {
  const sections: Array<{ heading: string; text: string }> = [];
  let heading = doc.title;
  let buffer: string[] = [];
  const flush = () => {
    const text = buffer.join('\n').trim();
    if (text) sections.push({ heading, text });
    buffer = [];
  };
  for (const line of doc.text.split('\n')) {
    const h = line.match(/^#{1,3}\s+(.*)/);
    if (h) {
      flush();
      heading = h[1].trim();
    } else buffer.push(line);
  }
  flush();

  const chunks: KnowledgeChunk[] = [];
  for (const section of sections) {
    let current = '';
    const push = () => {
      if (!current.trim()) return;
      chunks.push({
        id: `${doc.id}#${chunks.length}`,
        docId: doc.id,
        title: doc.title,
        heading: section.heading,
        text: current.trim(),
        url: doc.url,
        related: doc.related,
        source,
      });
      current = '';
    };
    for (const paragraph of section.text.split(/\n\s*\n/)) {
      if (current && current.length + paragraph.length > MAX_CHUNK) push();
      current += `${paragraph}\n\n`;
    }
    push();
  }
  return chunks;
}

function embeddingText(chunk: KnowledgeChunk) {
  return `${chunk.title} / ${chunk.heading}\n${chunk.text}`;
}

/** Loads every source and chunks its documents */
export async function loadAllChunks() {
  const sources = knowledgeSources();
  const loaded = await Promise.all(
    sources.map(async (source) => {
      try {
        const docs = await source.load();
        return { source, docs, error: undefined };
      } catch (error) {
        console.error(`Knowledge source ${source.id} failed:`, error);
        return { source, docs: [], error: String(error) };
      }
    }),
  );
  const chunks = loaded.flatMap(({ source, docs }) =>
    docs.flatMap((doc) => chunkDocument(doc, source.id)),
  );
  return { loaded, chunks };
}

/** Embeds chunks, or returns null when no embedding model is reachable */
export async function embedChunks(chunks: KnowledgeChunk[]) {
  if (!chunks.length) return [];
  try {
    const result = await embedMany({
      model: embeddingModel(),
      values: chunks.map(embeddingText),
    });
    return result.embeddings;
  } catch (error) {
    console.error('Embedding failed, keyword search only:', error);
    return null;
  }
}

async function buildIndex(): Promise<KnowledgeIndex> {
  const { loaded, chunks } = await loadAllChunks();
  let embeddings: number[][] | null = null;
  try {
    const result = await embedMany({
      model: embeddingModel(),
      values: chunks.map(embeddingText),
    });
    embeddings = result.embeddings;
  } catch (error) {
    // No gateway credits or no key: keyword search still works
    console.error(
      'Embedding the knowledge base failed, using keyword search:',
      error,
    );
  }

  return {
    chunks,
    embeddings,
    builtAt: Date.now(),
    sources: loaded.map(({ source, docs, error }) => ({
      id: source.id,
      name: source.name,
      documents: docs.length,
      ...(error && { error }),
    })),
  };
}

export async function getKnowledgeIndex() {
  if (index && Date.now() - index.builtAt < INDEX_TTL) return index;
  building ??= buildIndex().finally(() => {
    building = null;
  });
  index = await building;
  return index;
}

const STOP_WORDS = new Set(
  'a an and are as at be by did do does for from have how i in is it me my of on or so that the this to was what when where which who why with you your'.split(
    ' ',
  ),
);

function tokens(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

/** BM25 over the chunks, used when embeddings aren't available */
function keywordScores(query: string, chunks: KnowledgeChunk[]) {
  const q = tokens(query);
  const docs = chunks.map((c) => tokens(embeddingText(c)));
  const avg = docs.reduce((s, d) => s + d.length, 0) / Math.max(docs.length, 1);
  const df = new Map<string, number>();
  for (const d of docs)
    for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
  return docs.map((d) => {
    let score = 0;
    for (const term of q) {
      const tf = d.filter((t) => t === term).length;
      if (!tf) continue;
      const idf = Math.log(
        1 +
          (docs.length - (df.get(term) ?? 0) + 0.5) /
            ((df.get(term) ?? 0) + 0.5),
      );
      score += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (d.length / avg)));
    }
    return score;
  });
}

async function searchInMemory(query: string, limit: number) {
  const { chunks, embeddings, sources } = await getKnowledgeIndex();
  let method: 'embeddings' | 'keywords' = 'keywords';
  let scores: number[];
  if (embeddings) {
    try {
      const { embedding } = await embed({
        model: embeddingModel(),
        value: query,
      });
      scores = embeddings.map((e) => cosineSimilarity(embedding, e));
      method = 'embeddings';
    } catch {
      scores = keywordScores(query, chunks);
    }
  } else scores = keywordScores(query, chunks);

  const hits: SearchHit[] = chunks
    .map((chunk, i) => ({ ...chunk, score: scores[i] }))
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  return { hits, method, sources, backend: 'memory' as const };
}

/**
 * Retrieval: the vector store (Postgres + pgvector) when it has been ingested,
 * otherwise an in-memory index built from the same sources.
 * Vector search when an embedding model is reachable, full-text search when not.
 */
export async function searchKnowledge(query: string, limit = 4) {
  const store = vectorStore();
  if (store && (await store.isReady())) {
    try {
      const stats = await store.stats();
      let method: 'embeddings' | 'keywords' = 'keywords';
      let hits: SearchHit[] = [];
      if (stats.embedded > 0) {
        try {
          const { embedding } = await embed({
            model: embeddingModel(),
            value: query,
          });
          hits = await store.searchByVector(embedding, limit);
          method = 'embeddings';
        } catch {
          // fall through to full-text search
        }
      }
      if (!hits.length) hits = await store.searchByText(query, limit);
      return {
        hits,
        method,
        backend: store.name,
        sources: [{ id: 'store', name: store.name, documents: stats.chunks }],
      };
    } catch (error) {
      console.error('Vector store search failed, using memory:', error);
    }
  }
  return searchInMemory(query, limit);
}

/** Loads every source, embeds it and writes it to the vector store. Used by the ingest script. */
export async function ingestKnowledge(
  log: (line: string) => void = console.log,
) {
  const store = vectorStore();
  if (!store)
    throw new Error(
      'POSTGRES_URL is not set, so there is no store to ingest into.',
    );
  const { loaded } = await loadAllChunks();
  for (const { source, docs, error } of loaded) {
    if (error) {
      log(`- ${source.name}: skipped (${error})`);
      continue;
    }
    const chunks = docs.flatMap((doc) => chunkDocument(doc, source.id));
    const embeddings = await embedChunks(chunks);
    await store.replaceSource(source.id, chunks, embeddings);
    log(
      `- ${source.name}: ${docs.length} documents, ${chunks.length} chunks${embeddings ? ', embedded' : ', full-text only'}`,
    );
  }
  return store.stats();
}
