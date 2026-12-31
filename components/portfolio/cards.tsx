'use client';

import { ArrowUpRight, Download, GitFork, Star } from 'lucide-react';
import { skillById, type SkillId } from '@/content/portfolio';
import { AnimatedCard } from './animated-card';
import { cn } from '@/lib/utils';
import {
  type CardsOutput,
  formatCount,
  type LiveMetrics,
  type ProjectsOutput,
  type SelectItem,
  safeHref,
} from './types';

type ProjectWithLive = ProjectsOutput['projects'][number];

/** The one number that best shows a project's traction */
export function headlineMetric(live: LiveMetrics) {
  if (!live) return null;
  if (live.releaseDownloads)
    return {
      value: formatCount(live.releaseDownloads),
      label: 'release downloads',
    };
  const pkg = (live.npmMonthly ?? 0) + (live.pypiMonthly ?? 0);
  if (pkg)
    return { value: formatCount(pkg), label: 'package downloads / month' };
  if (live.stars)
    return { value: formatCount(live.stars), label: 'GitHub stars' };
  return null;
}

function MetricChips({ live }: { live: LiveMetrics }) {
  if (!live) return null;
  const chips = [
    live.stars !== undefined && {
      icon: Star,
      text: `${formatCount(live.stars)} stars`,
    },
    live.forks
      ? { icon: GitFork, text: `${formatCount(live.forks)} forks` }
      : null,
    live.npmMonthly !== undefined && {
      icon: Download,
      text: `${formatCount(live.npmMonthly)} npm / mo`,
    },
    live.pypiMonthly !== undefined && {
      icon: Download,
      text: `${formatCount(live.pypiMonthly)} PyPI / mo`,
    },
  ].filter(Boolean) as Array<{ icon: typeof Star; text: string }>;
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {chips.map(({ icon: Icon, text }) => (
        <span key={text} className="inline-flex items-center gap-1">
          <Icon className="size-3.5" aria-hidden="true" />
          {text}
        </span>
      ))}
    </div>
  );
}

export function ProjectCards({
  projects,
  highlightSkills = [],
  onSelect,
  bento = true,
}: {
  projects: ProjectWithLive[];
  highlightSkills?: SkillId[];
  onSelect?: SelectItem;
  bento?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project, index) => {
        // First card is wide; widen the last one too when that fills the final row
        const big =
          bento &&
          projects.length > 2 &&
          (index === 0 ||
            (index === projects.length - 1 && (projects.length + 1) % 3 === 2));
        const metric = headlineMetric(project.live);
        return (
          <AnimatedCard
            key={project.id}
            index={index}
            className={cn(
              'group relative flex min-h-56 flex-col gap-3 rounded-3xl border border-border/60 bg-card/60 p-6 transition-colors hover:border-border',
              big && 'sm:col-span-2 bg-gradient-to-br from-card to-background',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="font-mono text-xs uppercase tracking-wide text-primary">
                {project.featured ? 'Featured' : project.tags[0]}
              </span>
              {(project.demoUrl ?? project.url) && (
                <a
                  href={project.demoUrl ?? project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Open ${project.title}`}
                >
                  <ArrowUpRight className="size-4" />
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSelect?.(project.id)}
              tabIndex={-1}
              className="text-left outline-none hover:text-primary"
            >
              <h3
                className={cn(
                  'font-semibold tracking-tight',
                  big ? 'text-3xl' : 'text-xl',
                )}
              >
                {project.title}
              </h3>
            </button>
            <p
              className={cn(
                'text-muted-foreground',
                big ? 'max-w-xl text-base' : 'text-sm',
              )}
            >
              {project.summary}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {project.skills.slice(0, 5).map((s) => (
                <span
                  key={s}
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-xs',
                    highlightSkills.includes(s)
                      ? 'border-primary/60 bg-primary/10 text-foreground'
                      : 'border-border/60 text-muted-foreground',
                  )}
                >
                  {skillById.get(s)?.label ?? s}
                </span>
              ))}
            </div>
            {onSelect && (
              <button
                type="button"
                onClick={() => onSelect(project.id)}
                className="self-start text-sm font-medium text-primary hover:underline"
              >
                Explore this project →
              </button>
            )}
            <div className="mt-auto flex items-end justify-between gap-3 pt-2">
              <MetricChips live={project.live} />
              {metric && (
                <div className="text-right">
                  <div className="text-2xl font-bold tabular-nums">
                    {metric.value}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {metric.label}
                  </div>
                </div>
              )}
            </div>
          </AnimatedCard>
        );
      })}
    </div>
  );
}

export function CustomCards({
  title,
  cards,
  onSelect,
}: CardsOutput & { onSelect?: SelectItem }) {
  return (
    <section aria-label={title ?? 'Cards'}>
      {title && (
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">
          {title}
        </h3>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => (
          <AnimatedCard
            index={index}
            key={card.title}
            className="flex flex-col gap-2 rounded-3xl border border-border/60 bg-card/60 p-5"
          >
            {card.eyebrow && (
              <span className="font-mono text-xs uppercase tracking-wide text-primary">
                {card.eyebrow}
              </span>
            )}
            {card.stat && (
              <div className="text-3xl font-bold tabular-nums">{card.stat}</div>
            )}
            {card.itemId && onSelect ? (
              <button
                type="button"
                onClick={() => card.itemId && onSelect(card.itemId)}
                className="text-left font-semibold hover:underline"
              >
                {card.title}
              </button>
            ) : (
              <h4 className="font-semibold">{card.title}</h4>
            )}
            <p className="text-sm text-muted-foreground">{card.body}</p>
            {card.tags.length > 0 && (
              <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                {card.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-border/60 px-2 py-0.5 text-xs text-muted-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
            {safeHref(card.url) && (
              <a
                href={safeHref(card.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Open link
              </a>
            )}
          </AnimatedCard>
        ))}
      </div>
    </section>
  );
}
