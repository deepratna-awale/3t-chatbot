import 'server-only';
import { projects, type Project } from '@/content/portfolio';

/** Live numbers for a project. Any field can be missing when its source is down or not set up. */
export interface ProjectMetrics {
  projectId: string;
  stars?: number;
  forks?: number;
  lastPush?: string;
  releaseDownloads?: number;
  latestRelease?: string;
  npmWeekly?: number;
  npmMonthly?: number;
  npmYearly?: number;
  pypiWeekly?: number;
  pypiMonthly?: number;
  fetchedAt: string;
}

const HOUR = 60 * 60;

function githubHeaders(): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    ...(process.env.GITHUB_TOKEN && {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    }),
  };
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(6000),
      next: { revalidate: HOUR },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch (error) {
    console.error(`Metrics fetch failed for ${url}:`, error);
    return null;
  }
}

async function githubRepoStats(repo: string) {
  const data = await getJson<{
    stargazers_count: number;
    forks_count: number;
    pushed_at: string;
  }>(`https://api.github.com/repos/${repo}`, { headers: githubHeaders() });
  if (!data) return {};
  return {
    stars: data.stargazers_count,
    forks: data.forks_count,
    lastPush: data.pushed_at,
  };
}

async function releaseDownloads(repo: string) {
  const releases = await getJson<
    Array<{ tag_name: string; assets: Array<{ download_count: number }> }>
  >(`https://api.github.com/repos/${repo}/releases?per_page=100`, {
    headers: githubHeaders(),
  });
  if (!releases) return {};
  const total = releases.reduce(
    (sum, release) =>
      sum + release.assets.reduce((s, asset) => s + asset.download_count, 0),
    0,
  );
  return { releaseDownloads: total, latestRelease: releases[0]?.tag_name };
}

async function npmDownloads(pkg: string) {
  const point = (period: string) =>
    getJson<{ downloads: number }>(
      `https://api.npmjs.org/downloads/point/${period}/${encodeURIComponent(pkg)}`,
    );
  const [week, month, year] = await Promise.all([
    point('last-week'),
    point('last-month'),
    point('last-year'),
  ]);
  return {
    npmWeekly: week?.downloads,
    npmMonthly: month?.downloads,
    npmYearly: year?.downloads,
  };
}

async function pypiDownloads(pkg: string) {
  // PyPI has no download API of its own; pypistats.org publishes the BigQuery numbers
  const data = await getJson<{
    data: { last_week: number; last_month: number };
  }>(`https://pypistats.org/api/packages/${encodeURIComponent(pkg)}/recent`);
  return {
    pypiWeekly: data?.data.last_week,
    pypiMonthly: data?.data.last_month,
  };
}

export async function getProjectMetrics(
  project: Project,
): Promise<ProjectMetrics> {
  const { githubRepo, releaseRepo, npmPackage, pypiPackage } = project.metrics;
  const [github, releases, npm, pypi] = await Promise.all([
    githubRepo ? githubRepoStats(githubRepo) : {},
    releaseRepo ? releaseDownloads(releaseRepo) : {},
    npmPackage ? npmDownloads(npmPackage) : {},
    pypiPackage ? pypiDownloads(pypiPackage) : {},
  ]);
  return {
    projectId: project.id,
    ...github,
    ...releases,
    ...npm,
    ...pypi,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getMetricsFor(projectIds?: string[]) {
  const chosen = projectIds?.length
    ? projects.filter((p) => projectIds.includes(p.id))
    : projects;
  const withSources = chosen.filter(
    (p) =>
      p.metrics.githubRepo ||
      p.metrics.releaseRepo ||
      p.metrics.npmPackage ||
      p.metrics.pypiPackage,
  );
  return Promise.all(withSources.map(getProjectMetrics));
}

export interface SiteVisitors {
  pageviews: number;
  visitors: number;
  sinceDays: number;
}

/**
 * Page views and visitors from Vercel Web Analytics.
 * Needs VERCEL_ANALYTICS_TOKEN (a read-only token, server side only) and
 * VERCEL_ANALYTICS_PROJECT (project id or name). VERCEL_ANALYTICS_TEAM is the team id or slug.
 * Returns null when it isn't set up, so nothing breaks in forks of this public repo.
 */
export async function getSiteVisitors(
  sinceDays = 30,
): Promise<SiteVisitors | null> {
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  const project = process.env.VERCEL_ANALYTICS_PROJECT;
  if (!token || !project) return null;
  const params = new URLSearchParams({
    projectId: project,
    since: String(Date.now() - sinceDays * 24 * 60 * 60 * 1000),
    until: String(Date.now()),
  });
  const team = process.env.VERCEL_ANALYTICS_TEAM;
  if (team) params.set(team.startsWith('team_') ? 'teamId' : 'slug', team);
  const data = await getJson<{
    data: { pageviews?: number; visitors?: number };
  }>(`https://api.vercel.com/v1/query/web-analytics/visits/count?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (typeof data?.data?.pageviews !== 'number') return null;
  return {
    pageviews: data.data.pageviews,
    visitors: data.data.visitors ?? 0,
    sinceDays,
  };
}
