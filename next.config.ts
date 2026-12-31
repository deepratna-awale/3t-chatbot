import type { NextConfig } from 'next';

// Sent with every response. The CSP leaves scripts and styles alone (Next.js
// inlines both) and only blocks framing, plugins and <base> tricks.
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "object-src 'none'",
      "form-action 'self'",
    ].join('; '),
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // The portfolio is the home page; the chat lives at /chat
  async redirects() {
    return [{ source: '/', destination: '/about', permanent: false }];
  },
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
