import 'server-only';
import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  parseFrontMatter,
  type KnowledgeDocument,
  type KnowledgeSource,
} from './types';

/**
 * Markdown and text files in an S3 bucket, the way a production knowledge base usually lives.
 * Turn it on with KNOWLEDGE_S3_BUCKET (and optionally KNOWLEDGE_S3_PREFIX, AWS_REGION).
 * Credentials come from the standard AWS environment variables or role; give it read-only access.
 */
export function s3Source(
  bucket = process.env.KNOWLEDGE_S3_BUCKET,
  prefix = process.env.KNOWLEDGE_S3_PREFIX ?? '',
): KnowledgeSource {
  return {
    id: 's3',
    name: bucket ? `S3 (${bucket})` : 'S3 (not configured)',
    async load() {
      if (!bucket) return [];
      const client = new S3Client({
        region: process.env.AWS_REGION ?? 'us-east-1',
      });
      const docs: KnowledgeDocument[] = [];
      let token: string | undefined;
      do {
        const page = await client.send(
          new ListObjectsV2Command({
            Bucket: bucket,
            Prefix: prefix,
            ContinuationToken: token,
          }),
        );
        for (const object of page.Contents ?? []) {
          const key = object.Key;
          if (!key || !/\.(md|txt)$/i.test(key) || (object.Size ?? 0) > 200_000)
            continue;
          const file = await client.send(
            new GetObjectCommand({ Bucket: bucket, Key: key }),
          );
          const raw = (await file.Body?.transformToString('utf-8')) ?? '';
          const { data, body } = parseFrontMatter(raw);
          docs.push({
            id: `s3:${key}`,
            title: typeof data.title === 'string' ? data.title : key,
            text: body,
            related: Array.isArray(data.related) ? data.related : [],
          });
        }
        token = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (token && docs.length < 500);
      return docs;
    },
  };
}
