'use client';

import { formatCount, type MetricsOutput } from './types';

interface Tile {
  value: string;
  label: string;
  hint?: string;
}

/** Turns live metrics into tiles, biggest signals first */
export function metricTiles({
  metrics,
  visitors,
}: Omit<MetricsOutput, 'durationMs'>): Tile[] {
  const tiles: Tile[] = [];
  const stars = metrics.reduce((sum, m) => sum + (m.stars ?? 0), 0);
  if (stars)
    tiles.push({
      value: formatCount(stars),
      label: 'GitHub stars',
      hint: 'across my projects',
    });
  for (const m of metrics) {
    if (m.releaseDownloads)
      tiles.push({
        value: formatCount(m.releaseDownloads),
        label: `${m.title} downloads`,
        hint: m.latestRelease ? `latest ${m.latestRelease}` : 'GitHub releases',
      });
    if (m.npmMonthly !== undefined)
      tiles.push({
        value: formatCount(m.npmMonthly),
        label: `${m.title} on npm`,
        hint: 'downloads, last 30 days',
      });
    if (m.pypiMonthly !== undefined)
      tiles.push({
        value: formatCount(m.pypiMonthly),
        label: `${m.title} on PyPI`,
        hint: 'downloads, last 30 days',
      });
  }
  if (visitors)
    tiles.push({
      value: formatCount(visitors.visitors),
      label: 'visitors',
      hint: `last ${visitors.sinceDays} days`,
    });
  return tiles;
}

export function MetricTiles(props: Omit<MetricsOutput, 'durationMs'>) {
  const tiles = metricTiles(props);
  if (!tiles.length)
    return (
      <p className="text-sm text-muted-foreground">
        Live numbers aren't available right now.
      </p>
    );
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map((t) => (
        <div
          key={t.label}
          className="rounded-2xl border border-border/60 bg-card/60 p-4"
        >
          <div className="text-3xl font-bold tabular-nums tracking-tight">
            {t.value}
          </div>
          <div className="mt-1 text-sm font-medium">{t.label}</div>
          {t.hint && (
            <div className="text-xs text-muted-foreground">{t.hint}</div>
          )}
        </div>
      ))}
    </div>
  );
}

/** A scrolling strip of the same numbers, for under the hero */
export function MetricTicker(props: Omit<MetricsOutput, 'durationMs'>) {
  const tiles = metricTiles(props);
  if (!tiles.length) return null;
  const items = [...tiles, ...tiles];
  return (
    <div
      className="overflow-hidden border-y border-border/50"
      aria-label="Live numbers"
    >
      <div className="flex w-max animate-[ticker_40s_linear_infinite] gap-12 py-4 font-mono text-sm text-muted-foreground motion-reduce:animate-none">
        {items.map((t, i) => (
          <span
            key={`${t.label}-${i}`}
            className="whitespace-nowrap"
            aria-hidden={i >= tiles.length}
          >
            <span className="font-medium text-foreground">{t.value}</span>{' '}
            {t.label}
            {t.hint ? ` · ${t.hint}` : ''}
          </span>
        ))}
      </div>
    </div>
  );
}
