import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AboutExperience } from '@/components/portfolio/about-experience';
import { auth } from '../(auth)/auth';

export const metadata = {
  title: 'About Deepratna Awale - Interactive Portfolio & Chat',
  description:
    'Get to know Deepratna Awale through an interactive chat experience. Explore his projects, work experience, education, and AI expertise. Features GitHub integration and AI-powered project descriptions.',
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
    title: 'About Deepratna Awale - Interactive Portfolio & Chat',
    description:
      'Get to know Deepratna Awale through an interactive chat experience. Explore his projects, work experience, education, and AI expertise.',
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
    title: 'About Deepratna Awale - Interactive Portfolio & Chat',
    description:
      'Get to know Deepratna Awale through an interactive chat experience. Explore his projects, work experience, education, and AI expertise.',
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
