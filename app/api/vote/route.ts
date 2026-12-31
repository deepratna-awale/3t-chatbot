import { auth } from '@/app/(auth)/auth';
import { z } from 'zod';
import {
  getChatById,
  getMessageById,
  getVotesByChatId,
  voteMessage,
} from '@/lib/db/queries';
import { TTTChatError } from '@/lib/errors';
import { isUuid } from '@/lib/utils';

const voteBodySchema = z.object({
  chatId: z.string().uuid(),
  messageId: z.string().uuid(),
  type: z.enum(['up', 'down']),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const chatId = searchParams.get('chatId');

  if (!isUuid(chatId)) {
    return new TTTChatError(
      'bad_request:api',
      'Parameter chatId is required.',
    ).toResponse();
  }

  const session = await auth();

  if (!session?.user) {
    return new TTTChatError('unauthorized:vote').toResponse();
  }

  const chat = await getChatById({ id: chatId });

  if (!chat) {
    // Chat doesn't exist yet (common for new chats), return empty votes array
    return Response.json([], { status: 200 });
  }

  if (chat.userId !== session.user.id) {
    return new TTTChatError('forbidden:vote').toResponse();
  }

  const votes = await getVotesByChatId({ id: chatId });

  return Response.json(votes, { status: 200 });
}

export async function PATCH(request: Request) {
  const parsed = voteBodySchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!parsed.success) {
    return new TTTChatError(
      'bad_request:api',
      'Parameters chatId, messageId, and type are required.',
    ).toResponse();
  }

  const { chatId, messageId, type } = parsed.data;

  const session = await auth();

  if (!session?.user) {
    return new TTTChatError('unauthorized:vote').toResponse();
  }

  const chat = await getChatById({ id: chatId });

  if (!chat) {
    return new TTTChatError('not_found:vote').toResponse();
  }

  if (chat.userId !== session.user.id) {
    return new TTTChatError('forbidden:vote').toResponse();
  }

  // The message must belong to this chat, not just any chat the caller owns
  const [votedMessage] = await getMessageById({ id: messageId });
  if (!votedMessage || votedMessage.chatId !== chatId) {
    return new TTTChatError('not_found:vote').toResponse();
  }

  try {
    await voteMessage({
      chatId,
      messageId,
      type: type,
    });
  } catch (error) {
    if (error instanceof TTTChatError) {
      return error.toResponse();
    }
    throw error;
  }

  return new Response('Message voted', { status: 200 });
}
