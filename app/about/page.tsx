import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AboutExperience } from '@/components/portfolio/about-experience';
import { auth } from '../(auth)/auth';

export const metadata = {
  title: { absolute: 'Deepratna Awale - Agent-Written Portfolio' },
  description:
    'An agent-written portfolio: ask a question and an AI agent answers as Deepratna Awale by drawing cards, timelines, graphs and live stats, using RAG, tools and skills.',
  keywords: [
    'Deepratna Awale',
    'portfolio',
    'AI developer',
    'web development',
    'GitHub projects',
    'interactive chat',
    'artificial intelligence',
    'software engineer',
  ],
  openGraph: {
    title: 'Deepratna Awale - Agent-Written Portfolio',
    description:
      'An agent-written portfolio: ask a question and an AI agent answers as Deepratna Awale by drawing cards, timelines, graphs and live stats, using RAG, tools and skills.',
    type: 'profile',
    url: 'https://deep-3t-chat.vercel.app/about',
    images: [
      {
        url: '/images/open-graph.png',
        width: 1200,
        height: 630,
        alt: 'Deepratna Awale - Interactive Portfolio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Deepratna Awale - Agent-Written Portfolio',
    description:
      'An agent-written portfolio: ask a question and an AI agent answers as Deepratna Awale by drawing cards, timelines, graphs and live stats, using RAG, tools and skills.',
    images: ['/images/open-graph.png'],
    creator: '@deepratna_awale',
  },
  icons: {
    icon: [
      {
        url: '/favicon.ico',
        sizes: 'any',
      },
      {
        url: '/favicon.png',
        type: 'image/png',
      },
    ],
  },
};

export default async function AboutPage() {
  const session = await auth();

  if (!session) {
    redirect('/api/auth/guest?redirectUrl=%2Fabout');
  }

  const cookieStore = await cookies();
  const modelIdFromCookie = cookieStore.get('chat-model');

  return (
    <AboutExperience
      initialChatModel={modelIdFromCookie?.value || 'chat-model'}
    />
  );
}
