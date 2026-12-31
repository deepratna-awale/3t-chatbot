import { signIn } from '@/app/(auth)/auth';
import { isCrawlerUserAgent, isDevelopmentEnvironment } from '@/lib/constants';
import { getToken } from 'next-auth/jwt';
import { NextResponse } from 'next/server';
import {
  clientIp,
  isRateLimited,
  limits,
  rateLimitWindows,
} from '@/lib/security/rate-limit';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const redirectUrl = searchParams.get('redirectUrl') || '/';

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: !isDevelopmentEnvironment,
  });

  if (token) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Every guest is a new row in the User table, so cap how fast one IP can make them
  const limited =
    !isCrawlerUserAgent(request.headers.get('user-agent')) &&
    (await isRateLimited({
      bucket: 'guest-ip-hour',
      id: clientIp(request),
      limit: limits.guestsPerHour(),
      windowSeconds: rateLimitWindows.HOUR,
    }));
  if (limited) {
    return new Response('Too many new sessions. Please try again later.', {
      status: 429,
      headers: { 'Retry-After': '3600' },
    });
  }

  return signIn('guest', { redirect: true, redirectTo: redirectUrl });
}
