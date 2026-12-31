'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { ArrowRight, ListTree, Loader2, Square } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import {
  connectionsOf,
  findItem,
  profile,
  projectById,
  projects,
  skillById,
  skills,
  timeline,
  timelineById,
  type SkillId,
} from '@/content/portfolio';
import { graphFor, overviewGraphIds } from '@/lib/portfolio/graph';
import type { ProjectMetrics, SiteVisitors } from '@/lib/portfolio/metrics';
import type { ChatMessage } from '@/lib/types';
import {
  cn,
  fetcher,
  fetchWithErrorHandlers,
  generateUUID,
  getSelectedChatModel,
} from '@/lib/utils';
import { TTTChatError } from '@/lib/errors';
import { toast } from '../toast';
import { AgentTrace } from './agent-trace';
import { AgentOrb, type AgentOrbSignal } from './agent-orb';
import { Markdown } from '@/components/markdown';
import { AnimatedCard } from './animated-card';
import { SiteDiagram } from './site-diagram';
import { ThemeToggle } from './theme-toggle';
import { SkillOrbit } from './skill-orbit';
import { CustomCards, ProjectCards } from './cards';
import { FitReport } from './fit-report';
import { KnowledgeSources } from './knowledge-sources';
import { MetricTicker, MetricTiles } from './metric-tiles';
import { NodeGraph } from './node-graph';
import { type TimelineItem, TimelineView } from './timeline-view';
import type {
  CardsOutput,
  CustomGraphOutput,
  CustomTimelineOutput,
  FitOutput,
  FocusOutput,
  GraphOutput,
  KnowledgeOutput,
  MetricsOutput,
  ProjectsOutput,
  TimelineOutput,
} from './types';

const DEFAULT_QUESTION = 'What have you shipped with LLMs?';

const PROMPTS = [
  'Give me the 30-second pitch',
  'What have you shipped with LLMs?',
  'Map your skills',
  'How popular is your open-source work?',
];

const ORBIT_SKILLS: SkillId[] = [
  'agents',
  'rag',
  'evals',
  'pytorch',
  'terraform',
  'diffusion',
  'typescript',
  'prompt',
];

function entriesToItems(entries: TimelineOutput['entries']): TimelineItem[] {
  return entries.map((e) => ({
    id: e.id,
    date: e.start,
    endDate: e.end ?? null,
    title: e.title,
    subtitle: e.org,
    kind: e.kind,
    highlights: e.highlights,
    skills: e.skills.map((id) => skillById.get(id)?.label ?? id),
  }));
}

/** Renders one tool result with the site's own components */
function ToolView({
  part,
  onSelect,
}: {
  part: ChatMessage['parts'][number];
  onSelect: (id: string) => void;
}) {
  if (!part.type.startsWith('tool-')) return null;
  const p = part as {
    type: string;
    state: string;
    output?: unknown;
    errorText?: string;
  };
  if (p.state === 'output-error') return null;
  if (p.state !== 'output-available') {
    if (p.type === 'tool-loadSkill' || p.type === 'tool-searchKnowledge')
      return null;
    return (
      <div
        className="h-40 animate-pulse rounded-3xl bg-muted/40"
        aria-label="Loading view"
      />
    );
  }
  // Card grids animate card by card; every other view arrives as one animated card
  const view = renderTool(p, onSelect);
  if (!view) return null;
  if (p.type === 'tool-showProjects' || p.type === 'tool-drawCards')
    return view;
  return <AnimatedCard className="rounded-3xl">{view}</AnimatedCard>;
}

function renderTool(
  p: { type: string; output?: unknown },
  onSelect: (id: string) => void,
) {
  switch (p.type) {
    case 'tool-showProjects': {
      const o = p.output as ProjectsOutput;
      return (
        <ProjectCards
          projects={o.projects}
          highlightSkills={o.highlightSkills}
          onSelect={onSelect}
        />
      );
    }
    case 'tool-showTimeline': {
      const o = p.output as TimelineOutput;
      return (
        <div className="rounded-3xl border border-border/60 bg-card/60 p-6">
          <TimelineView
            title="Journey"
            items={entriesToItems(o.entries)}
            highlight={o.highlight}
            onSelect={onSelect}
          />
        </div>
      );
    }
    case 'tool-showGraph':
    case 'tool-drawGraph': {
      const o = p.output as GraphOutput | CustomGraphOutput;
      return (
        <div className="rounded-3xl border border-border/60 bg-card/60 p-4">
          {'title' in o && o.title && (
            <h3 className="mb-2 text-sm font-medium text-muted-foreground">
              {o.title}
            </h3>
          )}
          <NodeGraph
            nodes={o.nodes}
            edges={o.edges}
            focusId={o.focusId}
            onSelect={onSelect}
          />
        </div>
      );
    }
    case 'tool-showMetrics':
      return <MetricTiles {...(p.output as MetricsOutput)} />;
    case 'tool-focusItem':
      return <FocusPanel focus={p.output as FocusOutput} onSelect={onSelect} />;
    case 'tool-analyzeJobFit':
      return <FitReport report={p.output as FitOutput} onSelect={onSelect} />;
    case 'tool-searchKnowledge':
      return <KnowledgeSources result={p.output as KnowledgeOutput} />;
    case 'tool-drawCards':
      return <CustomCards {...(p.output as CardsOutput)} onSelect={onSelect} />;
    case 'tool-drawTimeline': {
      const o = p.output as CustomTimelineOutput;
      return (
        <div className="rounded-3xl border border-border/60 bg-card/60 p-6">
          <TimelineView
            title={o.title}
            items={o.events.map((e) => ({
              date: e.date,
              title: e.title,
              detail: e.detail,
              itemId: e.itemId,
            }))}
            onSelect={onSelect}
          />
        </div>
      );
    }
    default:
      return null;
  }
}

/** Dark circular HUD that frames the orb: ticks, rings and a slow sweep */
function HudDisc({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-full bg-[radial-gradient(circle,#0b1a33_0%,#050b18_70%)] shadow-[0_0_80px_-10px_rgba(47,155,255,0.55)] ring-1 ring-sky-400/30',
        className,
      )}
    >
      {children}
      <svg
        viewBox="0 0 200 200"
        className="pointer-events-none absolute inset-0 size-full animate-[orbit-flat_60s_linear_infinite] text-sky-300/50 motion-reduce:animate-none"
        aria-hidden="true"
      >
        <circle
          cx="100"
          cy="100"
          r="96"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.4"
        />
        <circle
          cx="100"
          cy="100"
          r="90"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="1 4.2"
        />
        <circle
          cx="100"
          cy="100"
          r="84"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeDasharray="40 12 6 12"
          opacity="0.7"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 animate-[orbit-flat_8s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(125,211,252,0.18)_40deg,transparent_70deg)] motion-reduce:hidden" />
    </div>
  );
}

function FocusPanel({
  focus,
  onSelect,
}: { focus: FocusOutput; onSelect: (id: string) => void }) {
  const title =
    focus.project?.title ??
    focus.entry?.title ??
    focus.skill?.label ??
    focus.id;
  const lines = focus.project?.highlights ?? focus.entry?.highlights ?? [];
  return (
    <div className="rounded-3xl border border-primary/50 bg-primary/5 p-6">
      <span className="font-mono text-xs uppercase tracking-wide text-primary">
        {focus.project ? 'Project' : focus.entry ? focus.entry.org : 'Skill'}
      </span>
      <h3 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h3>
      {focus.project && (
        <p className="mt-2 text-muted-foreground">{focus.project.summary}</p>
      )}
      {lines.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
      {focus.connections.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {focus.connections.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelect(c.id)}
              className="rounded-full border border-border/60 px-2.5 py-0.5 text-xs hover:border-primary"
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A local, no-model view of an item the visitor clicked */
function localFocus(id: string): FocusOutput | null {
  const ref = findItem(id);
  if (!ref) return null;
  const project = ref.kind === 'project' ? projectById.get(id) : undefined;
  return {
    id,
    kind: ref.kind,
    project: project ? { ...project, live: null } : null,
    entry: ref.kind === 'timeline' ? (timelineById.get(id) ?? null) : null,
    skill: ref.kind === 'skill' ? (skillById.get(id as SkillId) ?? null) : null,
    connections: connectionsOf(id).map((c) => ({
      id: c,
      label:
        projectById.get(c)?.title ??
        timelineById.get(c)?.title ??
        skillById.get(c as SkillId)?.label ??
        c,
      kind: findItem(c)?.kind ?? 'skill',
    })),
    durationMs: 0,
  };
}

export function AboutExperience({
  initialChatModel,
}: { initialChatModel: string }) {
  const [chatId] = useState(generateUUID);
  const [input, setInput] = useState('');
  const [showTrace, setShowTrace] = useState(false);
  const [jdOpen, setJdOpen] = useState(false);
  const [jd, setJd] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [landed, setLanded] = useState<SkillId | null>(null);
  const jdRef = useRef<HTMLElement>(null);
  const [diagramOpen, setDiagramOpen] = useState(false);
  const diagramRef = useRef<HTMLElement>(null);
  const openDiagram = () => {
    setDiagramOpen(true);
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        diagramRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        }),
      ),
    );
  };
  // Whatever a button opens is scrolled into view, even if it was already open
  const openJd = () => {
    setJdOpen(true);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        jdRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        jdRef.current
          ?.querySelector('textarea')
          ?.focus({ preventScroll: true });
      }),
    );
  };
  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const answerRef = useRef<HTMLElement>(null);

  const { data: live } = useSWR<{
    metrics: ProjectMetrics[];
    visitors: SiteVisitors | null;
  }>('/about/api/metrics', fetcher, { revalidateOnFocus: false });

  const { messages, sendMessage, status, stop } = useChat<ChatMessage>({
    id: chatId,
    generateId: generateUUID,
    transport: new DefaultChatTransport({
      api: '/about/api/chat',
      fetch: fetchWithErrorHandlers,
      prepareSendMessagesRequest({ messages, id, body }) {
        return {
          body: {
            id,
            message: messages.at(-1),
            selectedChatModel: getSelectedChatModel(initialChatModel),
            selectedVisibilityType: 'private',
            ...body,
          },
        };
      },
    }),
    onError: (error) => {
      toast({
        type: 'error',
        description:
          error instanceof TTTChatError
            ? error.message
            : 'Something went wrong. Please try again.',
      });
    },
  });

  const busy = status === 'submitted' || status === 'streaming';

  // The orb mirrors the agent: folds while it thinks, locks into rings while
  // a tool runs, ripples while text streams, flushes when done.
  const [doneAt, setDoneAt] = useState(Number.NEGATIVE_INFINITY);
  const [errorAt, setErrorAt] = useState(Number.NEGATIVE_INFINITY);
  const lastStatus = useRef(status);
  useEffect(() => {
    const prev = lastStatus.current;
    lastStatus.current = status;
    if (prev === status) return;
    if (status === 'ready' && (prev === 'streaming' || prev === 'submitted')) {
      setDoneAt(performance.now());
    } else if (status === 'error') {
      setErrorAt(performance.now());
    }
  }, [status]);
  const lastAssistant =
    messages.at(-1)?.role === 'assistant' ? messages.at(-1) : undefined;
  const runningTools =
    status === 'streaming'
      ? (lastAssistant?.parts.filter(
          (p) =>
            p.type.startsWith('tool-') &&
            'state' in p &&
            (p.state === 'input-streaming' || p.state === 'input-available'),
        ).length ?? 0)
      : 0;
  const orbSignal: AgentOrbSignal = {
    phase:
      status === 'submitted'
        ? 'thinking'
        : status === 'streaming'
          ? lastAssistant?.parts.at(-1)?.type === 'text'
            ? 'speaking'
            : 'thinking'
          : 'idle',
    tools: runningTools,
    effort: (lastAssistant?.parts.length ?? 0) > 6 ? 'hard' : 'normal',
    doneAt,
    errorAt,
  };

  const ask = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setSelected(null);
    setViewIndex(null);
    sendMessage({ role: 'user', parts: [{ type: 'text', text: trimmed }] });
    setInput('');
    requestAnimationFrame(() =>
      answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  const select = (id: string) => {
    setSelected(id);
    requestAnimationFrame(() =>
      answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  const exchanges = useMemo(() => {
    const out: Array<{ question: string; answer?: ChatMessage }> = [];
    for (const m of messages) {
      if (m.role === 'user') {
        const text = m.parts.find((p) => p.type === 'text');
        out.push({ question: text && 'text' in text ? text.text : '' });
      } else if (m.role === 'assistant' && out.length)
        out[out.length - 1].answer = m;
    }
    return out;
  }, [messages]);

  const current = exchanges[viewIndex ?? exchanges.length - 1];
  const answer = current?.answer;
  const narration = answer?.parts
    .filter((p) => p.type === 'text')
    .map((p) => ('text' in p ? p.text : ''))
    .join(' ')
    .trim();
  const focus = selected ? localFocus(selected) : null;

  const featured = useMemo(
    () =>
      projects
        .filter((p) => p.featured)
        .map((p) => ({
          ...p,
          live: live?.metrics.find((m) => m.projectId === p.id) ?? null,
        })),
    [live],
  );
  const overview = useMemo(() => graphFor(overviewGraphIds()), []);
  const metricsForTiles = useMemo(
    () => ({
      metrics: (live?.metrics ?? []).map((m) => ({
        ...m,
        title: projectById.get(m.projectId)?.title ?? m.projectId,
      })),
      visitors: live?.visitors ?? null,
    }),
    [live],
  );

  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 pt-6">
        <Link href="/about" className="text-lg font-bold tracking-tight">
          {profile.nickname.toLowerCase()}
          <span className="text-primary">.</span>agent
        </Link>
        <nav className="flex flex-wrap items-center gap-5 text-sm text-muted-foreground">
          <a href="#answer" className="hover:text-foreground">
            Work
          </a>
          <button
            type="button"
            onClick={openJd}
            className="hover:text-foreground"
          >
            Hiring?
          </button>
          <a
            href={profile.links.resume}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            Resume
          </a>
          <Link
            href="/chat"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            3T Chat
          </Link>
          <span className="flex items-center gap-1.5">
            <span
              className="size-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            Building agents in St. John's
          </span>
          <ThemeToggle />
        </nav>
      </header>

      <section
        aria-label="Introduction"
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-8 px-6 pb-10 pt-14"
      >
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-6">
          <p className="font-mono text-sm text-primary">
            {profile.name} · {profile.headline}
          </p>
          <h1 className="text-[2.6rem] font-bold leading-[0.95] tracking-tighter sm:text-6xl lg:text-7xl">
            I build the ecosystems
            <br />
            <span className="text-primary">AI agents run on.</span>
          </h1>
          <p className="max-w-xl text-xl font-medium">
            Agentic systems, end to end: the agents themselves, plus the
            pipelines, tools, retrieval and evaluation behind them.
          </p>
          <p className="max-w-xl text-base text-muted-foreground">
            This page is one of them. My agent writes it live, out of a fixed
            set of components. Ask it anything and watch it rearrange.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              // An empty ask sends the question the box is suggesting
              ask(input.trim() ? input : DEFAULT_QUESTION);
            }}
            className="flex max-w-xl items-center gap-2 rounded-full border border-border bg-card/70 py-1.5 pl-5 pr-1.5 focus-within:ring-2 focus-within:ring-ring"
          >
            <label htmlFor="ask" className="sr-only">
              Ask my agent
            </label>
            <input
              id="ask"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask my agent: ${DEFAULT_QUESTION[0].toLowerCase()}${DEFAULT_QUESTION.slice(1)}`}
              className="min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
              maxLength={2000}
            />
            {busy ? (
              <button
                type="button"
                onClick={() => stop()}
                className="flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-medium"
              >
                <Square className="size-3.5" /> Stop
              </button>
            ) : (
              <button
                type="submit"
                className="flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                Ask <ArrowRight className="size-4" />
              </button>
            )}
          </form>
          <div className="flex flex-wrap gap-2">
            {PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => ask(p)}
                disabled={busy}
                className="min-h-9 rounded-full border border-border px-3.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              onClick={openJd}
              className="min-h-9 rounded-full border border-primary/50 px-3.5 text-sm text-foreground hover:bg-primary/10"
            >
              I'm hiring, check my job description
            </button>
            <button
              type="button"
              onClick={openDiagram}
              className="min-h-9 rounded-full border border-primary/50 px-3.5 text-sm text-foreground hover:bg-primary/10"
            >
              See how this site works
            </button>
          </div>
        </div>

        <div className="relative flex h-[380px] sm:h-[460px] flex-[1_1_320px] items-center justify-center overflow-hidden sm:overflow-visible">
          <SkillOrbit
            labels={ORBIT_SKILLS.map(
              (id) =>
                skills.find((s) => s.id === id)?.label.replace(/ \(.*\)/, '') ??
                id,
            )}
            className="w-[250px] sm:w-[520px]"
            aria-hidden
            onLand={(i) => setLanded(ORBIT_SKILLS[i] ?? null)}
          >
            <HudDisc className="relative size-[210px] sm:size-[320px]">
              <AgentOrb signal={orbSignal} className="absolute inset-0" />
            </HudDisc>
          </SkillOrbit>
          <div
            className="absolute bottom-0 flex h-10 items-center justify-center"
            aria-live="polite"
          >
            {landed ? (
              <button
                type="button"
                onClick={() => select(landed)}
                className="rounded-full bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground shadow-lg"
              >
                {skillById.get(landed)?.label}: see the work ↓
              </button>
            ) : (
              <span className="text-xs text-muted-foreground">
                Flick the ring to spin it
              </span>
            )}
          </div>
        </div>
      </section>

      <MetricTicker {...metricsForTiles} />

      {diagramOpen && (
        <section
          ref={diagramRef}
          aria-label="How this site works"
          className="mx-auto mt-10 max-w-6xl scroll-mt-6 px-6"
        >
          <div className="rounded-3xl border border-border/60 bg-card/60 p-6">
            <SiteDiagram onClose={() => setDiagramOpen(false)} />
          </div>
        </section>
      )}
      {jdOpen && (
        <section
          ref={jdRef}
          aria-label="Check a job description"
          className="mx-auto mt-10 max-w-6xl px-6"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (jd.trim().length < 40) return;
              ask(`Check my fit for this job description:\n\n${jd.trim()}`);
              setJdOpen(false);
              setJd('');
            }}
            className="flex flex-col gap-3 rounded-3xl border border-border/60 bg-card/60 p-6"
          >
            <label htmlFor="jd" className="font-medium">
              Paste a job description and my agent will check it against my real
              work, gaps included.
            </label>
            <textarea
              id="jd"
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              rows={8}
              maxLength={7900}
              className="rounded-2xl border border-border bg-background p-4 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={jd.trim().length < 40 || busy}
                className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                Check my fit
              </button>
              <button
                type="button"
                onClick={() => setJdOpen(false)}
                className="h-11 rounded-full px-5 text-sm text-muted-foreground hover:bg-muted"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <main
        id="answer"
        ref={answerRef}
        className="mx-auto flex max-w-6xl scroll-mt-6 flex-col gap-6 px-6 py-12"
      >
        {current && (
          <AnimatedCard
            key={answer?.id ?? current.question}
            className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-primary/30 bg-card/70 p-6"
          >
            <div className="max-w-3xl">
              <p className="text-sm text-muted-foreground">
                “
                {current.question.length > 140
                  ? `${current.question.slice(0, 140)}…`
                  : current.question}
                ”
              </p>
              <div className="mt-1 text-lg">
                <span className="font-mono text-sm text-primary">agent ▸</span>
                {narration ? (
                  <div className="mt-1 flex flex-col gap-1 [&_strong]:font-semibold [&_strong]:text-primary">
                    <Markdown>{narration}</Markdown>
                  </div>
                ) : (
                  <span className="ml-1">{busy ? 'Thinking…' : ''}</span>
                )}
                {busy && viewIndex === null && (
                  <Loader2 className="ml-2 inline size-4 animate-spin text-primary" />
                )}
              </div>
            </div>
            {answer && (
              <button
                type="button"
                onClick={() => setShowTrace((v) => !v)}
                aria-pressed={showTrace}
                className="flex min-h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 font-mono text-xs text-muted-foreground hover:text-foreground"
              >
                <ListTree className="size-3.5" />
                {showTrace ? 'hide trace' : 'show agent trace'}
              </button>
            )}
          </AnimatedCard>
        )}
        {answer && showTrace && <AgentTrace message={answer} />}

        {focus && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute right-4 top-4 rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
            >
              Close ✕
            </button>
            <FocusPanel focus={focus} onSelect={select} />
          </div>
        )}

        {answer ? (
          answer.parts.map((part, i) => (
            <ToolView key={`${answer.id}-${i}`} part={part} onSelect={select} />
          ))
        ) : (
          <>
            <ProjectCards projects={featured} onSelect={select} />
            <div className="grid grid-cols-1 gap-4">
              <div className="rounded-3xl border border-border/60 bg-card/60 p-4">
                <h3 className="mb-2 text-sm font-medium text-muted-foreground">
                  Skill graph: {overview.nodes.length} skills, projects and
                  roles
                </h3>
                <NodeGraph
                  nodes={overview.nodes}
                  edges={overview.edges}
                  onSelect={select}
                />
              </div>
              <div className="rounded-3xl border border-border/60 bg-card/60 p-6">
                <TimelineView
                  title="Journey"
                  items={entriesToItems(
                    timeline.filter(
                      (t) => t.kind === 'role' || t.kind === 'education',
                    ),
                  )}
                  onSelect={select}
                />
              </div>
            </div>
          </>
        )}

        {exchanges.length > 1 && (
          <nav
            aria-label="Earlier questions"
            className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-6 text-sm"
          >
            <span className="text-muted-foreground">Earlier:</span>
            {exchanges.map((ex, i) => (
              <button
                key={`${i}-${ex.question}`}
                type="button"
                onClick={() =>
                  setViewIndex(i === exchanges.length - 1 ? null : i)
                }
                className={cn(
                  'max-w-xs truncate rounded-full border px-3 py-1',
                  (viewIndex ?? exchanges.length - 1) === i
                    ? 'border-primary text-foreground'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                {ex.question.split('\n')[0]}
              </button>
            ))}
          </nav>
        )}
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 border-t border-border/60 px-6 py-8 text-sm text-muted-foreground">
        <span>
          {profile.name} · {profile.location}
        </span>
        <span className="flex gap-4">
          <a
            href={`mailto:${profile.links.email}`}
            className="hover:text-foreground"
          >
            Email
          </a>
          <a
            href={profile.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            GitHub
          </a>
          <a
            href={profile.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            LinkedIn
          </a>
          <a
            href={profile.links.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            Terminal portfolio
          </a>
        </span>
      </footer>
    </div>
  );
}
