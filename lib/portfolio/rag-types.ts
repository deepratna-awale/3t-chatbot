export interface KnowledgeChunk {
  id: string;
  docId: string;
  title: string;
  heading: string;
  text: string;
  url?: string;
  related: string[];
  source: string;
}
