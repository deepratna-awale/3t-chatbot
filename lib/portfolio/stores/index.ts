import 'server-only';
import { postgresStore } from './postgres';
import type { VectorStore } from './types';

let store: VectorStore | null | undefined;

/** The store retrieval reads from. Return a different VectorStore here to move off Postgres. */
export function vectorStore(): VectorStore | null {
  if (store === undefined) store = postgresStore();
  return store;
}

export type { StoredHit, VectorStore } from './types';
