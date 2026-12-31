import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getProfileData } from '@/lib/data/profile';
import {
  deleteExpiredRateLimits,
  deleteStaleGuestUsers,
} from '@/lib/db/queries';
import { ingestKnowledge } from '@/lib/portfolio/rag';
import { vectorStore } from '@/lib/portfolio/stores';

export async function POST(request: NextRequest) {
  if (!isCronRequest(request)) {
    return NextResponse.json(
      { success: false, message: 'Unauthorized' },
      { status: 401 },
    );
  }

  try {
    // Force refresh the profile data
    const data = await getProfileData(true);

    // Keep the knowledge store fresh, but only once someone has set it up with `pnpm knowledge:ingest`
    const store = vectorStore();
    const knowledge =
      store && (await store.isReady()) ? await ingestKnowledge(() => {}) : null;

    return NextResponse.json({
      success: true,
      message: 'Profile data refreshed successfully',
      lastUpdated: data.github.lastUpdated,
      repoCount: data.github.repos.length,
      knowledge,
    });
  } catch (error) {
    console.error('Error refreshing profile data:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to refresh profile data' },
      { status: 500 },
    );
  }
}

// Vercel Cron sends `Authorization: Bearer $CRON_SECRET` when CRON_SECRET is set
function isCronRequest(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  return (
    Boolean(secret) &&
    request.headers.get('authorization') === `Bearer ${secret}`
  );
}

export async function GET(request: NextRequest) {
  try {
    const isCron = isCronRequest(request);
    if (isCron) {
      await Promise.all([
        deleteExpiredRateLimits().catch((error) =>
          console.error('Error clearing expired rate limits:', error),
        ),
        deleteStaleGuestUsers({ olderThanDays: 60 }).catch((error) =>
          console.error('Error clearing stale guest users:', error),
        ),
      ]);
    }

    const data = await getProfileData(isCron);

    return NextResponse.json({
      success: true,
      data: {
        lastUpdated: data.github.lastUpdated,
        repoCount: data.github.repos.length,
        location: data.github.location,
        followers: data.github.followers,
        publicRepos: data.github.publicRepos,
      },
    });
  } catch (error) {
    console.error('Error getting profile data:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to get profile data' },
      { status: 500 },
    );
  }
}
