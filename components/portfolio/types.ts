import type { InferToolOutput } from 'ai';
import type { PortfolioTools } from '@/lib/portfolio/tools';

export type ProjectsOutput = InferToolOutput<PortfolioTools['showProjects']>;
export type TimelineOutput = InferToolOutput<PortfolioTools['showTimeline']>;
export type GraphOutput = InferToolOutput<PortfolioTools['showGraph']>;
export type MetricsOutput = InferToolOutput<PortfolioTools['showMetrics']>;
export type FocusOutput = InferToolOutput<PortfolioTools['focusItem']>;
export type FitOutput = InferToolOutput<PortfolioTools['analyzeJobFit']>;
export type KnowledgeOutput = InferToolOutput<
  PortfolioTools['searchKnowledge']
>;
export type SkillOutput = InferToolOutput<PortfolioTools['loadSkill']>;
export type CardsOutput = InferToolOutput<PortfolioTools['drawCards']>;
export type CustomGraphOutput = InferToolOutput<PortfolioTools['drawGraph']>;
export type CustomTimelineOutput = InferToolOutput<
  PortfolioTools['drawTimeline']
>;

export type LiveMetrics = ProjectsOutput['projects'][number]['live'];

/** Called when a visitor clicks a card, node or entry */
export type SelectItem = (id: string) => void;

export function formatCount(n: number | undefined | null) {
  if (n === undefined || n === null) return '–';
  if (n >= 10000) return `${(n / 1000).toFixed(0)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

/**
 * Returns the URL only if it is http(s). Model output and fetched sources can
 * carry javascript: or data: links, so every link built from them goes through this.
 */
export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.href
      : undefined;
  } catch {
    return undefined;
  }
}
