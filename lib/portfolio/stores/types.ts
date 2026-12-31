import type { KnowledgeChunk } from '../rag-types';

export interface StoredHit extends KnowledgeChunk {
  score: number;
}

export interface StoreStats {
  chunks: number;
  embedded: number;
  updatedAt: string | null;
}

/**
 * Where retrieved passages live. Swap Postgres for OpenSearch, Bedrock Knowledge Bases,
 * Pinecone and so on by implementing this interface and returning it from ./index.ts.
 */
export interface VectorStore {
  name: string;
  /** False when the store isn't set up yet (no table), so search falls back to memory */
  isReady(): Promise<boolean>;
  /** Replaces everything from one source */
  replaceSource(
    source: string,
    chunks: KnowledgeChunk[],
    embeddings: number[][] | null,
  ): Promise<void>;
  /** Nearest neighbours by cosine distance */
  searchByVector(embedding: number[], limit: number): Promise<StoredHit[]>;
  /** Full-text search, used when no embedding model is available */
  searchByText(query: string, limit: number): Promise<StoredHit[]>;
  stats(): Promise<StoreStats>;
}
