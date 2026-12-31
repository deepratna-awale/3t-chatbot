export const isProductionEnvironment = process.env.NODE_ENV === 'production';
export const isDevelopmentEnvironment = process.env.NODE_ENV === 'development';
export const isTestEnvironment = Boolean(
  process.env.PLAYWRIGHT_TEST_BASE_URL ||
    process.env.PLAYWRIGHT ||
    process.env.CI_PLAYWRIGHT,
);

export const guestRegex = /^guest-\d+$/;

/*
 * Crawlers and link-preview bots all share one guest account instead of
 * each getting a new row in the User table. The shared account can't chat
 * or upload (see lib/security/rate-limit.ts), so it never holds private data.
 */
export const CRAWLER_GUEST_EMAIL = 'guest-0';

const crawlerUserAgent =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|vercel|lighthouse|headless|curl|wget|python-requests|httpx|go-http-client|axios|node-fetch|java\//i;

export function isCrawlerUserAgent(userAgent: string | null | undefined) {
  // Playwright runs headless, and its tests need real guests
  if (isTestEnvironment) return false;
  return !userAgent || crawlerUserAgent.test(userAgent);
}
