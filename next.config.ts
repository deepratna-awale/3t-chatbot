import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The About agent reads its knowledge notes and skills from disk at runtime
  outputFileTracingIncludes: {
    '/about/api/chat': ['./content/knowledge/**/*', './content/skills/**/*'],
  },
  images: {
    remotePatterns: [
      {
        hostname: 'avatar.vercel.sh',
      },
    ],
  },
};

export default nextConfig;
