import { auth } from '@/app/(auth)/auth';
import { z } from 'zod';
import {
  deleteDocumentsByIdAfterTimestamp,
  getDocumentsById,
  saveDocument,
} from '@/lib/db/queries';
import { TTTChatError } from '@/lib/errors';
import { isUuid } from '@/lib/utils';

const documentBodySchema = z.object({
  // Image documents hold base64, so this is roomy but still bounded
  content: z.string().max(2_000_000),
  title: z.string().min(1).max(200),
  kind: z.enum(['text', 'code', 'image', 'sheet']),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!isUuid(id)) {
    return new TTTChatError(
      'bad_request:api',
      'Parameter id is missing',
    ).toResponse();
  }

  const session = await auth();

  if (!session?.user) {
    return new TTTChatError('unauthorized:document').toResponse();
  }

  const documents = await getDocumentsById({ id });

  const [document] = documents;

  if (!document) {
    return new TTTChatError('not_found:document').toResponse();
  }

  if (document.userId !== session.user.id) {
    return new TTTChatError('forbidden:document').toResponse();
  }

  return Response.json(documents, { status: 200 });
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!isUuid(id)) {
    return new TTTChatError(
      'bad_request:api',
      'Parameter id is required.',
    ).toResponse();
  }

  const session = await auth();

  if (!session?.user) {
    return new TTTChatError('unauthorized:document').toResponse();
  }

  const parsed = documentBodySchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return new TTTChatError(
      'bad_request:api',
      'Invalid document.',
    ).toResponse();
  }

  const { content, title, kind } = parsed.data;

  const documents = await getDocumentsById({ id });

  if (documents.length > 0) {
    const [document] = documents;

    if (document.userId !== session.user.id) {
      return new TTTChatError('forbidden:document').toResponse();
    }
  }

  const document = await saveDocument({
    id,
    content,
    title,
    kind,
    userId: session.user.id,
  });

  return Response.json(document, { status: 200 });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const timestamp = searchParams.get('timestamp');

  if (!isUuid(id)) {
    return new TTTChatError(
      'bad_request:api',
      'Parameter id is required.',
    ).toResponse();
  }

  if (!timestamp || Number.isNaN(new Date(timestamp).getTime())) {
    return new TTTChatError(
      'bad_request:api',
      'Parameter timestamp is required.',
    ).toResponse();
  }

  const session = await auth();

  if (!session?.user) {
    return new TTTChatError('unauthorized:document').toResponse();
  }

  const documents = await getDocumentsById({ id });

  const [document] = documents;

  if (!document) {
    return new TTTChatError('not_found:document').toResponse();
  }

  if (document.userId !== session.user.id) {
    return new TTTChatError('forbidden:document').toResponse();
  }

  const documentsDeleted = await deleteDocumentsByIdAfterTimestamp({
    id,
    timestamp: new Date(timestamp),
  });

  return Response.json(documentsDeleted, { status: 200 });
}
