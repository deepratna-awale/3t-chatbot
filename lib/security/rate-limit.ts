import 'server-only';

import { createHash } from 'node:crypto';
import { ipAddress } from '@vercel/functions';
import { consumeRateLimit } from '@/lib/db/queries';
import { TTTChatError } from '@/lib/errors';
import { CRAWLER_GUEST_EMAIL, isTestEnvironment } from '@/lib/constants';
import type { Session } from 'next-auth';

/*
 * Per-user daily limits only stop honest visitors: anyone can drop the guest
 * cookie and get a fresh guest. These limits are keyed by client IP (hashed,
 * never stored raw) and by a site-wide budget, so one script can't run up the
 * model bill or fill the database. Every number can be tuned with an env var.
 */

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function envNumber(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const limits = {
  chatPerMinute: () => envNumber('RATE_LIMIT_CHAT_PER_MINUTE', 8),
  chatPerDay: () => envNumber('RATE_LIMIT_CHAT_PER_DAY', 60),
  // Circuit breaker for the whole site, so the model bill has a ceiling
  chatSiteWidePerDay: () => envNumber('RATE_LIMIT_CHAT_SITE_PER_DAY', 2000),
  guestsPerHour: () => envNumber('RATE_LIMIT_GUESTS_PER_HOUR', 20),
  loginsPer15Minutes: () => envNumber('RATE_LIMIT_LOGINS_PER_15_MIN', 10),
  registrationsPerDay: () => envNumber('RATE_LIMIT_REGISTRATIONS_PER_DAY', 5),
  uploadsPerDay: () => envNumber('RATE_LIMIT_UPLOADS_PER_DAY', 20),
};

/** The client IP from a Request, or from the headers of a server action */
export function clientIp(source: Request | Headers) {
  const headers = source instanceof Request ? source.headers : source;
  const fromVercel =
    source instanceof Request ? ipAddress(source) : headers.get('x-real-ip');

  return (
    fromVercel ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function hashed(value: string) {
  return createHash('sha256')
    .update(`${process.env.AUTH_SECRET ?? ''}:${value}`)
    .digest('hex')
    .slice(0, 32);
}

/**
 * Counts a hit and says whether it is over the limit. Fails open if the
 * counter itself errors, so a database hiccup doesn't take the site down.
 */
export async function isRateLimited({
  bucket,
  id,
  limit,
  windowSeconds,
}: {
  bucket: string;
  id: string;
  limit: number;
  windowSeconds: number;
}) {
  if (isTestEnvironment) return false;

  try {
    const row = await consumeRateLimit({
      key: `${bucket}:${hashed(id)}`,
      windowSeconds,
    });
    return (row?.count ?? 0) > limit;
  } catch (error) {
    console.error(`Rate limit check failed for ${bucket}:`, error);
    return false;
  }
}

/** Returns a 429 response when the caller is over a chat limit, else null */
export async function enforceChatLimits(request: Request, session: Session) {
  if (session.user.email === CRAWLER_GUEST_EMAIL) {
    return new TTTChatError('forbidden:chat').toResponse();
  }

  const ip = clientIp(request);

  const checks = await Promise.all([
    isRateLimited({
      bucket: 'chat-ip-minute',
      id: ip,
      limit: limits.chatPerMinute(),
      windowSeconds: MINUTE,
    }),
    isRateLimited({
      bucket: 'chat-ip-day',
      id: ip,
      limit: limits.chatPerDay(),
      windowSeconds: DAY,
    }),
    isRateLimited({
      bucket: 'chat-user-minute',
      id: session.user.id,
      limit: limits.chatPerMinute(),
      windowSeconds: MINUTE,
    }),
    isRateLimited({
      bucket: 'chat-site-day',
      id: 'all',
      limit: limits.chatSiteWidePerDay(),
      windowSeconds: DAY,
    }),
  ]);

  return checks.some(Boolean)
    ? new TTTChatError('rate_limit:chat').toResponse()
    : null;
}

export const rateLimitWindows = { MINUTE, HOUR, DAY };

/*
 * Only the latest messages go to the model. Long chats otherwise resend their
 * whole history on every turn, and the cost grows with each message.
 */
export const MAX_HISTORY_MESSAGES = 20;

export function trimHistory<T>(messages: T[]) {
  return messages.slice(-MAX_HISTORY_MESSAGES);
}
