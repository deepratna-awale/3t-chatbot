'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Pause, Play, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * An interactive map of how this page answers a question. Every box is a part
 * that really runs; click one to read what it does, or play a question
 * through the whole path.
 */

interface DiagramNode {
  id: string;
  label: string;
  sub: string;
  x: number; // centre, percent of the width
  y: number; // centre, percent of the height
  kind: 'visitor' | 'server' | 'model' | 'data' | 'ui';
  detail: string;
  where?: string;
}

const NODES: DiagramNode[] = [
  {
    id: 'ask',
    label: 'Ask bar',
    sub: 'your question',
    x: 8,
    y: 50,
    kind: 'visitor',
    detail:
      'You type a question, pick a suggestion, paste a job description, or press Ask with an empty box to send the suggested question. The page streams the answer back as it is written.',
    where: 'components/portfolio/about-experience.tsx',
  },
  {
    id: 'route',
    label: 'Chat API',
    sub: 'Next.js route on Vercel',
    x: 27,
    y: 50,
    kind: 'server',
    detail:
      'A serverless route checks the request, gives you a guest session, applies fair-use limits so nobody can run up the bill, keeps the conversation short, and saves it. Secrets such as the model key live only in server environment variables, never in the browser or the public repo.',
    where: 'app/about/api/chat/route.ts',
  },
  {
    id: 'planner',
    label: 'Planner',
    sub: 'picks the best view',
    x: 45,
    y: 20,
    kind: 'model',
    detail:
      'Before answering, a small fast model reads your question and what you have already seen, and picks the view that fits best: project cards, a timeline, a graph, live numbers, a deep dive or a fit report. It steers away from repeating earlier answers. You can see its choice as step 0 in the agent trace.',
    where: 'lib/portfolio/planner.ts',
  },
  {
    id: 'agent',
    label: 'Agent',
    sub: 'Grok, up to 6 steps',
    x: 45,
    y: 62,
    kind: 'model',
    detail:
      'The main model answers as me. It follows the plan, calls tools in a loop (up to six steps), and writes only a one or two sentence caption. The views do the talking.',
    where: 'AI SDK streamText with tools',
  },
  {
    id: 'skills',
    label: 'Skills',
    sub: 'SKILL.md playbooks',
    x: 66,
    y: 12,
    kind: 'data',
    detail:
      'Agent skills are short markdown playbooks (draw a node graph, a timeline, cards, a recruiter pitch). The agent loads one only when it needs it, so the prompt stays small.',
    where: 'content/skills/*/SKILL.md',
  },
  {
    id: 'knowledge',
    label: 'Knowledge search',
    sub: 'RAG over my content',
    x: 66,
    y: 38,
    kind: 'data',
    detail:
      'Retrieval over markdown notes, project READMEs from GitHub, web pages and an optional S3 bucket. It reads from a Postgres index (pgvector on Neon) once that index has been loaded, otherwise from an in-memory index of the same files. It uses vector search when an embedding model is available and falls back to keyword (BM25) search when not. The agent trace shows which method and which store answered each search.',
    where: 'lib/portfolio/rag.ts, lib/portfolio/sources/',
  },
  {
    id: 'live',
    label: 'Live data',
    sub: 'GitHub, npm, PyPI, analytics',
    x: 66,
    y: 64,
    kind: 'data',
    detail:
      'Real numbers fetched on the server and cached: GitHub stars and release downloads, npm and PyPI downloads, and visitors from Vercel Web Analytics. The ticker under the hero uses the same source.',
    where: 'lib/portfolio/metrics.ts',
  },
  {
    id: 'content',
    label: 'Content',
    sub: 'one swappable file',
    x: 66,
    y: 88,
    kind: 'data',
    detail:
      'Profile, timeline, projects and skills live in one typed file plus a few markdown notes. Fork the repo, swap them for yours, and the whole page and agent follow.',
    where: 'content/portfolio.ts, content/knowledge/',
  },
  {
    id: 'tools',
    label: 'View tools',
    sub: 'typed JSON out',
    x: 84,
    y: 46,
    kind: 'server',
    detail:
      'Each tool returns typed data, never HTML: showProjects, showTimeline, showGraph, showMetrics, focusItem, analyzeJobFit, plus drawCards, drawGraph and drawTimeline for custom views. Inputs are validated, and links are checked before they render.',
    where: 'lib/portfolio/tools.ts',
  },
  {
    id: 'cards',
    label: 'Animated cards',
    sub: 'site components',
    x: 91,
    y: 84,
    kind: 'ui',
    detail:
      'The browser turns each tool result into the site’s own React components: cards, timelines, graphs and metric tiles, animated with Framer Motion. The model chooses what to show; it never writes the page’s markup itself.',
    where: 'components/portfolio/',
  },
];

const EDGES: Array<[string, string]> = [
  ['ask', 'route'],
  ['route', 'planner'],
  ['planner', 'agent'],
  ['route', 'agent'],
  ['agent', 'skills'],
  ['agent', 'knowledge'],
  ['agent', 'live'],
  ['agent', 'content'],
  ['skills', 'tools'],
  ['knowledge', 'tools'],
  ['live', 'tools'],
  ['content', 'tools'],
  ['tools', 'cards'],
];

/** The order a question travels in when you press play */
const PATH = [
  'ask',
  'route',
  'planner',
  'agent',
  'skills',
  'knowledge',
  'live',
  'tools',
  'cards',
];

const KIND_STYLE: Record<DiagramNode['kind'], string> = {
  visitor: 'border-emerald-500/60',
  server: 'border-sky-500/60',
  model: 'border-blue-600/70',
  data: 'border-amber-500/60',
  ui: 'border-violet-500/60',
};

const byId = new Map(NODES.map((n) => [n.id, n]));

export function SiteDiagram({ onClose }: { onClose?: () => void }) {
  const [selected, setSelected] = useState<string>('ask');
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setSelected((current) => {
        const next = PATH.indexOf(current) + 1;
        if (next >= PATH.length) {
          setPlaying(false);
          return current;
        }
        return PATH[next];
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [playing]);

  const node = byId.get(selected) ?? NODES[0];
  const step = PATH.indexOf(selected);
  const lit = (a: string, b: string) => selected === a || selected === b;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            How this site works
          </h2>
          <p className="text-sm text-muted-foreground">
            Click any part, or play a question through the whole path.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              if (!playing && step === PATH.length - 1) setSelected('ask');
              setPlaying((p) => !p);
            }}
            className="flex min-h-9 items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            {playing ? (
              <Pause className="size-4" />
            ) : (
              <Play className="size-4" />
            )}
            {playing ? 'Pause' : 'Follow a question'}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close the diagram"
              className="flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-sm text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" /> Close
            </button>
          )}
        </div>
      </div>

      {/* Wide screens: the flow diagram */}
      <div className="relative hidden aspect-[2.6/1] w-full sm:block">
        <svg
          className="absolute inset-0 size-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {EDGES.map(([a, b]) => {
            const from = byId.get(a);
            const to = byId.get(b);
            if (!from || !to) return null;
            const on = lit(a, b);
            const mid = (from.x + to.x) / 2;
            const d = `M ${from.x} ${from.y} C ${mid} ${from.y}, ${mid} ${to.y}, ${to.x} ${to.y}`;
            return (
              <g key={`${a}-${b}`}>
                <path
                  d={d}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  className={cn(
                    'transition-colors duration-500',
                    on ? 'stroke-primary' : 'stroke-border',
                  )}
                  strokeWidth={on ? 2 : 1.2}
                />
                {on && !reduce && (
                  <path
                    d={d}
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    className="stroke-primary"
                    strokeWidth={3}
                    strokeDasharray="2 14"
                    strokeLinecap="round"
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from="16"
                      to="0"
                      dur="0.6s"
                      repeatCount="indefinite"
                    />
                  </path>
                )}
              </g>
            );
          })}
        </svg>
        {NODES.map((n) => (
          <motion.button
            key={n.id}
            type="button"
            onClick={() => {
              setPlaying(false);
              setSelected(n.id);
            }}
            aria-pressed={selected === n.id}
            animate={
              selected === n.id && !reduce ? { scale: 1.08 } : { scale: 1 }
            }
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            style={{ left: `${n.x}%`, top: `${n.y}%`, x: '-50%', y: '-50%' }}
            className={cn(
              'absolute flex w-[8rem] flex-col rounded-2xl border-2 bg-card px-3 py-2 text-left shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
              KIND_STYLE[n.kind],
              selected === n.id &&
                'border-primary shadow-[0_0_24px_rgba(0,113,227,0.35)]',
            )}
          >
            <span className="text-sm font-semibold leading-tight">
              {n.label}
            </span>
            <span className="text-[11px] leading-tight text-muted-foreground">
              {n.sub}
            </span>
          </motion.button>
        ))}
      </div>

      {/* Small screens: the same steps as a list */}
      <ol className="flex flex-col gap-2 sm:hidden">
        {NODES.map((n, i) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setSelected(n.id);
              }}
              aria-pressed={selected === n.id}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl border-2 bg-card px-3 py-2 text-left',
                KIND_STYLE[n.kind],
                selected === n.id && 'border-primary bg-blue-500/10',
              )}
            >
              <span className="font-mono text-xs text-muted-foreground">
                {i + 1}
              </span>
              <span className="text-sm font-semibold">{n.label}</span>
              <span className="text-xs text-muted-foreground">{n.sub}</span>
            </button>
          </li>
        ))}
      </ol>

      <motion.div
        key={node.id}
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border/60 bg-muted/30 p-5"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold">{node.label}</h3>
          {step >= 0 && (
            <span className="font-mono text-xs text-muted-foreground">
              step {step + 1} of {PATH.length}
            </span>
          )}
        </div>
        <p className="mt-2 max-w-3xl text-foreground/85">{node.detail}</p>
        {node.where && (
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            in the repo: {node.where}
          </p>
        )}
      </motion.div>
    </div>
  );
}
