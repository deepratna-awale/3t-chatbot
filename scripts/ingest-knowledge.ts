/**
 * Loads every knowledge source (content/knowledge, GitHub READMEs, web pages, S3),
 * chunks and embeds it, and writes it to the vector store (Postgres + pgvector).
 *
 *   pnpm knowledge:ingest
 *
 * Needs POSTGRES_URL. Embeddings need the AI Gateway (AI_GATEWAY_API_KEY or OIDC);
 * without them the chunks are stored for full-text search only.
 */
import { config } from 'dotenv';

config({ path: '.env.local' });

async function main() {
  const { ingestKnowledge } = await import('../lib/portfolio/rag');
  console.log('Ingesting knowledge sources...');
  const stats = await ingestKnowledge();
  console.log(
    `Done: ${stats.chunks} chunks in the store, ${stats.embedded} with embeddings.`,
  );
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
