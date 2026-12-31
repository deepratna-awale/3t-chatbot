import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';

import { auth } from '@/app/(auth)/auth';

export const dynamic = 'force-dynamic';
import { Chat } from '@/components/chat';
import { getChatById, getMessagesByChatId } from '@/lib/db/queries';
import { DataStreamHandler } from '@/components/data-stream-handler';
import { DEFAULT_CHAT_MODEL } from '@/lib/ai/models';
import { convertToUIMessages, isUuid } from '@/lib/utils';

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const { id } = params;
  const chat = isUuid(id) ? await getChatById({ id }) : undefined;

  // Metadata is rendered for anyone who has the link, so only a public
  // chat's title may appear in it
  const title =
    chat?.visibility === 'public' ? chat.title : 'AI Chat Conversation';

  return {
    title: `${title} - AI Chat`,
    description:
      'Continue your AI conversation with advanced AI models. Enjoy intelligent responses, code execution, and file analysis capabilities.',
    keywords: [
      'AI chat',
      'conversation',
      'artificial intelligence',
      'AI assistant',
      'code execution',
    ],
    openGraph: {
      title: `${title} - AI Chat`,
      description:
        'Continue your AI conversation with advanced AI models. Enjoy intelligent responses, code execution, and file analysis capabilities.',
      type: 'website',
      url: `https://deep-3t-chat.vercel.app/chat/${id}`,
      images: [
        {
          url: '/images/open-graph.png',
          width: 1200,
          height: 630,
          alt: 'AI Chat Conversation',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} - AI Chat`,
      description:
        'Continue your AI conversation with advanced AI models. Enjoy intelligent responses, code execution, and file analysis capabilities.',
      images: ['/images/open-graph.png'],
      creator: '@deepratna_awale',
    },
  };
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { id } = params;

  if (!isUuid(id)) {
    notFound();
  }

  const chat = await getChatById({ id });

  if (!chat) {
    notFound();
  }

  const session = await auth();

  if (!session) {
    redirect('/api/auth/guest');
  }

  if (chat.visibility === 'private') {
    if (!session.user) {
      return notFound();
    }

    if (session.user.id !== chat.userId) {
      return notFound();
    }
  }

  const messagesFromDb = await getMessagesByChatId({
    id,
  });

  const uiMessages = convertToUIMessages(messagesFromDb);

  const cookieStore = await cookies();
  const chatModelFromCookie = cookieStore.get('chat-model');

  if (!chatModelFromCookie) {
    return (
      <>
        <Chat
          id={chat.id}
          initialMessages={uiMessages}
          initialChatModel={DEFAULT_CHAT_MODEL}
          initialVisibilityType={chat.visibility}
          isReadonly={session?.user?.id !== chat.userId}
          session={session}
          autoResume={true}
        />
        <DataStreamHandler />
      </>
    );
  }

  return (
    <>
      <Chat
        id={chat.id}
        initialMessages={uiMessages}
        initialChatModel={chatModelFromCookie.value}
        initialVisibilityType={chat.visibility}
        isReadonly={session?.user?.id !== chat.userId}
        session={session}
        autoResume={true}
      />
      <DataStreamHandler />
    </>
  );
}
